import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  CartStatus,
  EventStatus,
  PickupPointStatus,
  ProductStatus,
  SupplierStatus,
  type Prisma,
} from '@prisma/client';
import {
  CompteStripeIndisponible,
  resoudreCompteEncaisseur,
} from '../../common/helpers/compte-stripe';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../database/prisma.service';
import { StripeService } from '../payments/stripe.service';
import { GroupsService } from '../groups/groups.service';
import { LoyaltyService, MIN_PAYABLE_CENTS } from '../loyalty/loyalty.service';
import { SlotsService } from '../slots/slots.service';
import type { CreateCartDto } from './dto/create-cart.dto';
import type { UpdateCartDto } from './dto/update-cart.dto';
import type { AddCartItemDto } from './dto/add-cart-item.dto';
import type { RemplacerArticlesDto } from './dto/remplacer-articles.dto';
import type { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { assertOrganisationOuverte } from '../../common/helpers/organisation-ouverte';
import { modeDeCommande } from '../../common/helpers/mode-de-commande';
import {
  assertCreneauCompatible,
  assertPointDeRetraitCompatible,
} from '../../common/helpers/retrait-compatible';
import { disponible, rendreLeStock, retenirLeStock } from '../stock/retenue-stock';

/**
 * COMBIEN DE TEMPS UN PANIER RESTE VALABLE — cinq minutes d'inactivité.
 *
 * Il était de trente minutes, et surtout : `expiresAt` était ÉCRIT et
 * jamais lu. Le statut `EXPIRED` existait dans le schéma sans que rien ne
 * le pose. Un panier d'avant-hier pouvait donc encore être payé.
 *
 * Ramené à cinq minutes à la demande du propriétaire, et pour une raison
 * qui tient : entre le moment où un client choisit et celui où il paie,
 * un autre peut avoir pris le dernier article. Plus l'écart est long,
 * plus on encaisse pour quelque chose qu'on ne servira pas.
 *
 * CINQ MINUTES D'INACTIVITÉ, et non depuis l'ouverture : chaque geste sur
 * le panier repousse l'échéance. Quelqu'un qui compose sa commande
 * tranquillement n'est pas coupé au milieu.
 *
 * ET L'ÉCHÉANCE NE S'APPLIQUE JAMAIS À UN PAIEMENT ENGAGÉ. Un panier passé
 * en `CHECKOUT_PENDING` est protégé : expirer pendant une
 * authentification bancaire encaisserait l'argent sans créer la commande —
 * très exactement le pire des deux mondes.
 */
const CART_TTL_MS = 5 * 60 * 1000;

/** Shape returned to the API: cart + items + computed totals. */
export interface CartWithTotals {
  id: string;
  userId: string;
  eventId: string;
  supplierId: string;
  pickupPointId: string | null;
  status: CartStatus;
  expiresAt: Date;
  items: Array<{
    id: string;
    productId: string;
    productName: string;
    unitPriceCents: number;
    quantity: number;
    lineTotalCents: number;
  }>;
  subtotalCents: number;
  totalCents: number;
  currency: string;
  /** PHASE 20 — fidélité appliquée à ce panier. */
  loyalty: {
    /** Le club a-t-il activé le programme sur ce lieu ? */
    enabled: boolean;
    /** Solde du client chez ce club (0 si programme désactivé). */
    balance: number;
    /** Points effectivement appliqués (peut être < demandé si plafonné). */
    pointsUsed: number;
    /** Réduction correspondante, déjà déduite de `totalCents`. */
    discountCents: number;
    /** Valeur d'un point en centimes — permet à l'app de simuler un montant. */
    pointValueCents: number;
  };
}

/**
 * CartService owns the customer-side cart lifecycle.
 *
 * Critical rules from /brain:
 * - V1 = single-vendor: ONE cart targets ONE supplier within ONE event.
 * - Cart items reference live products — prices are NOT snapshotted here.
 *   The snapshot happens at Order creation (Bloc 5.6).
 * - Stock is NOT decremented at cart time, only at Order creation.
 * - A cart belongs to exactly one user — checked on every operation.
 * - A cart can only be modified while in OPEN status. CHECKOUT_PENDING,
 *   CONVERTED, EXPIRED and ABANDONED are terminal for editing.
 */
/** Response payload of POST /carts/:id/checkout */
export interface CheckoutResponse {
  cartId: string;
  /**
   * Comment le client va payer.
   *
   * `natif` : l'app ouvre SA PROPRE feuille de paiement, sans navigateur et
   * sans sortir de l'application. C'est le chemin du téléphone.
   *
   * `web` : la page hébergée par Stripe. C'est le chemin du navigateur, où il
   * n'y a pas de feuille native — et le repli du téléphone quand le serveur
   * n'a pas de clé publiable.
   */
  mode: 'natif' | 'web';
  /**
   * Le laissez-passer de l'intention de paiement, pour la feuille native.
   *
   * Il n'ouvre QUE ce paiement-là : il ne permet ni de le lire, ni d'en créer
   * un autre, ni de toucher au compte. C'est pour cela qu'il peut voyager
   * jusqu'au téléphone.
   */
  clientSecret?: string;
  /** Clé publiable (`pk_…`) — l'app en a besoin pour parler à Stripe. */
  publishableKey?: string;
  /**
   * Page de paiement hébergée par Stripe. L'app l'ouvre, le client paie, le
   * webhook crée la commande. Aucun numéro de carte ne passe par notre code.
   */
  checkoutUrl?: string;
  amountCents: number;
  currency: string;
  status: CartStatus;
}

/** Le contenu sur lequel un montant de paiement a été calculé. */
interface PanierAttendu {
  lignes: { id: string; productId: string; quantity: number }[];
  redeemedPoints: number;
  selectedSlotId: string | null;
  pickupPointId: string | null;
}

/** Le panier relu sous verrou est-il exactement celui qui a été chiffré ? */
function memeContenu(
  actuel: Omit<PanierAttendu, 'lignes'> & { items: PanierAttendu['lignes'] },
  attendu: PanierAttendu,
): boolean {
  if (
    actuel.redeemedPoints !== attendu.redeemedPoints ||
    actuel.selectedSlotId !== attendu.selectedSlotId ||
    actuel.pickupPointId !== attendu.pickupPointId ||
    actuel.items.length !== attendu.lignes.length
  ) {
    return false;
  }
  const parId = new Map(attendu.lignes.map((l) => [l.id, l]));
  return actuel.items.every((it) => {
    const l = parId.get(it.id);
    return !!l && l.productId === it.productId && l.quantity === it.quantity;
  });
}

@Injectable()
export class CartService {
  private readonly logger = new Logger(CartService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly stripe: StripeService,
    private readonly groups: GroupsService,
    private readonly loyaltyService: LoyaltyService,
    private readonly slotsService: SlotsService,
    private readonly config: ConfigService,
  ) {}

  // ─── Create / Read ───────────────────────────────────────────

  /**
   * Creates a new cart bound to the caller.
   *
   * Guards:
   * - Event must exist and be ACTIVE.
   * - Supplier must be attached to the event.
   * - PickupPoint (if provided) must belong to the same event/venue/supplier scope.
   * - Caller cannot have another OPEN cart for the same event+supplier — reuse it instead.
   */
  async create(userId: string, dto: CreateCartDto): Promise<CartWithTotals> {
    const event = await this.prisma.event.findUnique({
      where: { id: dto.eventId },
    });
    if (!event) throw new NotFoundException('Event not found');

    // Phase 14.4 — PRIVATE events require group membership. A non-member gets
    // the same 404 as a missing event (checked BEFORE the status check below so
    // the existence/state of a private event is never leaked to a non-member).
    if (!(await this.groups.canAccessEvent(dto.eventId, userId))) {
      throw new NotFoundException('Event not found');
    }

    if (event.status !== EventStatus.ACTIVE) {
      throw new BadRequestException('Event is not active — cannot create cart');
    }

    // Club suspendu : aucune commande ne part. Vérifié ici et au paiement — un
    // panier ouvert avant la suspension ne doit pas pouvoir être réglé après.
    await assertOrganisationOuverte(this.prisma, event.organizationId);

    // Un lieu passé à Flaix ne prend plus de commande Break Eat. Vérifié ici
    // ET au paiement : un panier ouvert avant la bascule ne doit pas pouvoir
    // être réglé après. Voir `assertEncoreSurBreakEat`.
    await this.assertEncoreSurBreakEat(dto.eventId);
    // Supplier must be attached to this event via the EventSupplier junction.
    const eventSupplier = await this.prisma.eventSupplier.findFirst({
      where: { eventId: dto.eventId, supplierId: dto.supplierId },
    });
    if (!eventSupplier) {
      throw new BadRequestException('Supplier is not attached to this event');
    }

    // Une buvette FERMÉE ne prend plus de commande.
    //
    // Le bouton « fermer la buvette » du poste opérateur n'avait aucun effet
    // ici : le serveur acceptait toujours, et l'app affichait la buvette comme
    // ouverte. L'opératrice fermait, et les commandes continuaient d'arriver.
    const buvette = await this.prisma.supplier.findUnique({
      where: { id: dto.supplierId },
      select: { name: true, status: true },
    });
    if (!buvette) throw new NotFoundException('Supplier not found');
    if (buvette.status !== SupplierStatus.OPEN) {
      throw new BadRequestException(
        `« ${buvette.name} » est fermée pour le moment. Choisis une autre buvette.`,
      );
    }

    if (dto.pickupPointId) {
      await this.assertPickupPointCompatible(
        dto.pickupPointId,
        dto.eventId,
        dto.supplierId,
        event.venueId,
      );
    }

    // Point de retrait : choisi POUR le client quand il n'a rien choisi.
    //
    // L'app ne demande jamais de comptoir : le client a déjà désigné sa buvette,
    // et lui faire choisir « Comptoir Nord » quand il n'y en a qu'un serait une
    // question sans intérêt, posée au moment le plus pressé.
    //
    // Le mode démo faisait ce repli en silence ; le vrai paiement, lui, EXIGE un
    // point de retrait. En retirant la démo, le parcours s'est donc cassé pour
    // tout le monde. On résout ici, une fois, et tout l'aval en hérite —
    // paiement seul comme ardoise partagée.
    const pickupPointId = dto.pickupPointId ?? (await this.premierPointDeRetrait(dto));

    // Reuse an existing OPEN cart if any
    const existingOpen = await this.prisma.cart.findFirst({
      where: {
        userId,
        eventId: dto.eventId,
        supplierId: dto.supplierId,
        status: CartStatus.OPEN,
      },
    });
    // RÉUTILISER, et non refuser.
    //
    // Le commentaire ci-dessus disait « reuse » depuis l'origine, mais le code
    // levait un conflit : un client dont le paiement échouait — pour une
    // rupture de stock, une session expirée, n'importe quoi — restait bloqué
    // 30 minutes sur « Un panier est déjà ouvert », sans aucun recours. Il ne
    // pouvait ni reprendre ce panier, ni en ouvrir un autre.
    //
    // Or un panier ouvert sur le MÊME événement et la MÊME buvette, c'est
    // exactement celui que le client veut reprendre. On le lui rend, et on
    // repousse son échéance puisqu'il s'en sert à l'instant.
    //
    // Le point de retrait est actualisé s'il en a choisi un autre entre-temps.
    if (existingOpen) {
      await this.prisma.cart.update({
        where: { id: existingOpen.id },
        data: {
          expiresAt: new Date(Date.now() + CART_TTL_MS),
          // Un panier repris sans comptoir en reçoit un : sinon il resterait
          // impossible à payer jusqu'à son expiration.
          ...(pickupPointId ? { pickupPointId } : {}),
        },
      });
      this.logger.log(`Cart reused: ${existingOpen.id} user=${userId} event=${dto.eventId}`);
      return this.computeView(existingOpen.id);
    }

    const expiresAt = new Date(Date.now() + CART_TTL_MS);

    const cart = await this.prisma.cart.create({
      data: {
        userId,
        eventId: dto.eventId,
        supplierId: dto.supplierId,
        pickupPointId,
        expiresAt,
      },
    });

    this.logger.log(
      `Cart created: ${cart.id} user=${userId} event=${dto.eventId} supplier=${dto.supplierId}`,
    );
    return this.computeView(cart.id);
  }

  /** Reads a cart + items + totals. Caller must own it. */
  async findOne(cartId: string, userId: string): Promise<CartWithTotals> {
    await this.requireOwnership(cartId, userId);
    return this.computeView(cartId);
  }

  // ─── Cart metadata (pickup point) ────────────────────────────

  async update(cartId: string, userId: string, dto: UpdateCartDto): Promise<CartWithTotals> {
    const cart = await this.requireOwnership(cartId, userId);
    this.requireEditable(cart.status);

    if (dto.pickupPointId !== undefined) {
      const event = await this.prisma.event.findUnique({
        where: { id: cart.eventId },
        select: { venueId: true },
      });
      if (!event) throw new NotFoundException('Cart event no longer exists');

      await this.assertPickupPointCompatible(
        dto.pickupPointId,
        cart.eventId,
        cart.supplierId,
        event.venueId,
      );
    }

    await this.modifierSiOuvert(cartId, (tx) =>
      tx.cart.update({
        where: { id: cartId },
        data: {
          ...(dto.pickupPointId !== undefined && { pickupPointId: dto.pickupPointId }),
        },
      }),
    );

    return this.computeView(cartId);
  }

  // ─── Items ───────────────────────────────────────────────────

  /**
   * Adds (or merges) an item. If the product already exists in the cart,
   * the quantity is incremented.
   */
  async addItem(cartId: string, userId: string, dto: AddCartItemDto): Promise<CartWithTotals> {
    const cart = await this.requireOwnership(cartId, userId);
    this.requireEditable(cart.status);

    await this.assertProductOrderable(dto.productId, cart.supplierId, cart.pickupPointId);

    // AVANT d'écrire : la quantité visée est ce qu'il y a déjà, plus ce qui
    // est demandé. Ajouter trois fois deux bières doit buter sur le stock au
    // même endroit qu'en demander six d'un coup.
    const dejaAuPanier = await this.prisma.cartItem.findUnique({
      where: { cartId_productId: { cartId, productId: dto.productId } },
      select: { quantity: true },
    });
    await this.verifierStockDisponible(
      dto.productId,
      cart.pickupPointId,
      (dejaAuPanier?.quantity ?? 0) + dto.quantity,
    );

    await this.modifierSiOuvert(cartId, (tx) =>
      tx.cartItem.upsert({
        where: {
          cartId_productId: { cartId, productId: dto.productId },
        },
        create: {
          cartId,
          productId: dto.productId,
          quantity: dto.quantity,
        },
        update: {
          // Increment when the product is already in the cart
          quantity: { increment: dto.quantity },
        },
      }),
    );

    this.logger.log(`Cart item added: cart=${cartId} product=${dto.productId} +${dto.quantity}`);
    return this.computeView(cartId);
  }

  /**
   * LE CONTENU VOULU, POSÉ EN UNE FOIS — et deux fois de suite sans dégât.
   *
   * `addItem` AJOUTE, et c'est juste pour un bouton « + ». Mais l'écran de
   * paiement s'en servait pour SYNCHRONISER : à chaque tentative, il créait
   * le panier (qui réutilise celui déjà ouvert) puis renvoyait chaque ligne.
   * Une tentative qui échouait après l'ajout — Stripe, points, réseau —
   * laissait le panier ouvert, et la suivante additionnait les mêmes
   * quantités. Deux bières devenaient quatre, le client payait quatre, et son
   * écran affichait toujours deux.
   *
   * Ici les quantités sont ABSOLUES : renvoyer deux fois la même demande
   * donne le même panier. C'est la différence entre « ajoute deux bières » et
   * « j'en veux deux ».
   *
   * ── ET LE STOCK EST VÉRIFIÉ SUR LE TOTAL ────────────────────
   *
   * `addItem` devait ruser — lire ce qui est déjà au panier pour vérifier la
   * somme. Ici la quantité demandée EST le total : il n'y a rien à
   * reconstituer, donc rien à se tromper.
   *
   * ── CE QUI N'EST PAS ENVOYÉ EST RETIRÉ ──────────────────────
   *
   * C'est tout l'intérêt d'un remplacement, et c'est aussi ce qui le rend
   * dangereux avec un corps incomplet. Le DTO refuse donc une liste vide :
   * vider un panier se fait article par article, délibérément.
   */
  async remplacerLesArticles(
    cartId: string,
    userId: string,
    dto: RemplacerArticlesDto,
  ): Promise<CartWithTotals> {
    const cart = await this.requireOwnership(cartId, userId);
    this.requireEditable(cart.status);

    // UN SEUL PRODUIT PAR LIGNE. Deux lignes du même produit rendraient le
    // résultat dépendant de l'ordre d'application — exactement l'ambiguïté
    // qu'on vient de supprimer.
    const vus = new Set<string>();
    for (const article of dto.items) {
      if (vus.has(article.productId)) {
        throw new BadRequestException(
          `Le produit ${article.productId} est demandé deux fois — une seule ligne par produit.`,
        );
      }
      vus.add(article.productId);
    }

    // On refuse AVANT d'écrire quoi que ce soit : un panier à moitié
    // remplacé serait pire que pas de remplacement du tout.
    for (const article of dto.items) {
      await this.assertProductOrderable(article.productId, cart.supplierId, cart.pickupPointId);
      await this.verifierStockDisponible(
        article.productId,
        cart.pickupPointId,
        article.quantity,
      );
    }

    // LA RETENUE NE VAUT PLUS RIEN si le contenu change. Posée sur trois
    // bières, elle ne dit rien d'un panier qui en porte cinq. Le paiement la
    // reprendra sur le contenu réel.
    await this.rendreLaRetenueDeStock(cartId);

    await this.modifierSiOuvert(cartId, async (tx) => {
      await tx.cartItem.deleteMany({
        where: { cartId, productId: { notIn: [...vus] } },
      });
      for (const article of dto.items) {
        await tx.cartItem.upsert({
          where: { cartId_productId: { cartId, productId: article.productId } },
          create: { cartId, productId: article.productId, quantity: article.quantity },
          // `set`, jamais `increment` : c'est toute la différence.
          update: { quantity: article.quantity },
        });
      }
      // Chaque geste du client repousse l'échéance — personne n'est coupé en
      // composant sa commande. Même règle que `addItem`.
      await tx.cart.update({
        where: { id: cartId },
        data: { expiresAt: new Date(Date.now() + CART_TTL_MS) },
      });
    });

    this.logger.log(
      `Panier ${cartId} remplace : ${dto.items.length} ligne(s), quantites absolues.`,
    );
    return this.computeView(cartId);
  }

  async updateItem(
    cartId: string,
    itemId: string,
    userId: string,
    dto: UpdateCartItemDto,
  ): Promise<CartWithTotals> {
    const cart = await this.requireOwnership(cartId, userId);
    this.requireEditable(cart.status);

    const item = await this.prisma.cartItem.findFirst({
      where: { id: itemId, cartId },
    });
    if (!item) throw new NotFoundException('Cart item not found');

    await this.assertProductOrderable(item.productId, cart.supplierId, cart.pickupPointId);

    await this.verifierStockDisponible(item.productId, cart.pickupPointId, dto.quantity);

    await this.modifierSiOuvert(cartId, (tx) =>
      tx.cartItem.update({
        where: { id: itemId },
        data: { quantity: dto.quantity },
      }),
    );

    return this.computeView(cartId);
  }

  async removeItem(cartId: string, itemId: string, userId: string): Promise<CartWithTotals> {
    const cart = await this.requireOwnership(cartId, userId);
    this.requireEditable(cart.status);

    const result = await this.modifierSiOuvert(cartId, (tx) =>
      tx.cartItem.deleteMany({
        where: { id: itemId, cartId },
      }),
    );
    if (result.count === 0) throw new NotFoundException('Cart item not found');

    return this.computeView(cartId);
  }

  // ─── Checkout ────────────────────────────────────────────────

  /**
   * Transitions an OPEN cart to CHECKOUT_PENDING and creates a Stripe PaymentIntent.
   *
   * Guards:
   * - Cart must be OPEN.
   * - Cart must have a pickupPointId.
   * - Cart must have at least one item.
   * - Every item must still be orderable (price re-read, stock re-checked).
   * - Supplier must have stripeAccountStatus = ACTIVE.
   *
   * Idempotency:
   * - Stripe idempotencyKey = `cart_${cartId}` — calling /checkout twice for the
   *   same cart returns the SAME PaymentIntent, never a duplicate.
   * - If a paymentIntentId is already stored on the cart, we return its current
   *   state instead of creating a new one.
   */
  async checkout(
    cartId: string,
    userId: string,
    plateforme: 'native' | 'web' = 'web',
  ): Promise<CheckoutResponse> {
    const cart = await this.requireOwnership(cartId, userId);

    // Phase 14.4 — re-verify PRIVATE-event access (membership may have been
    // revoked between cart creation and checkout).
    await this.assertEventStillAccessible(cart.eventId, userId);
    await this.assertOrganisationEncoreOuverte(cart.eventId);

    // Re-entrée : un client qui revient sur l'écran de paiement doit retrouver
    // LA MÊME page, pas une seconde. La clé d'idempotence `cart_<id>` s'en
    // charge côté Stripe — le même appel renvoie la même session, donc la même
    // adresse. On laisse donc repasser un panier déjà engagé.
    if (cart.status !== CartStatus.OPEN && cart.status !== CartStatus.CHECKOUT_PENDING) {
      throw new BadRequestException(`Cart is ${cart.status} and cannot be checked out`);
    }

    /**
     * UN PANIER PÉRIMÉ NE SE PAIE PAS.
     *
     * `expiresAt` était écrit à chaque ouverture et n'était LU nulle part ;
     * le statut `EXPIRED` existait dans le schéma sans que rien ne le pose.
     * Un panier d'avant-hier pouvait encore partir au paiement, avec les
     * prix et les stocks d'avant-hier.
     *
     * Seul un panier `OPEN` est concerné. Un `CHECKOUT_PENDING` a déjà son
     * paiement engagé : l'expirer encaisserait l'argent sans créer la
     * commande.
     */
    if (cart.status === CartStatus.OPEN && cart.expiresAt.getTime() <= Date.now()) {
      // ET ON REND LA PLACE DU CRÉNEAU, s'il en tenait une.
      //
      // Un panier OUVERT peut en tenir : la place est prise avant Stripe, et
      // un appel à Stripe qui échoue laisse le panier OUVERT avec sa place.
      // Le périmer sans la rendre la perdrait pour la soirée.
      if (cart.selectedSlotId && cart.slotReservedAt) {
        await this.slotsService.libererUnePlace(cart.selectedSlotId);
      }
      // ET LES ARTICLES RETENUS. Sans cela, chaque panier périmé gèlerait des
      // articles que personne n'achète : en fin de soirée, une étagère
      // annoncée vide serait pleine, et le club aurait refusé des clients
      // pour rien.
      await this.rendreLaRetenueDeStock(cartId);
      await this.prisma.cart.update({
        where: { id: cartId },
        data: { status: CartStatus.EXPIRED, slotReservedAt: null, stockReservedAt: null },
      });
      throw new BadRequestException(
        'Ton panier a expiré — reprends ta commande, les stocks ont pu changer.',
      );
    }

    // Le lieu a pu passer à Flaix pendant que le client composait sa commande.
    // Refuser ici ne coûte qu'un message : rien n'est encore débité.
    await this.assertEncoreSurBreakEat(cart.eventId);

    if (!cart.pickupPointId) {
      throw new BadRequestException(
        'Aucun point de retrait n’est associé à cette commande. ' +
          'Le club doit en créer un pour cette buvette dans son back-office.',
      );
    }

    // À qui va l'argent : le compte du CLUB, sauf exploitant tiers.
    // Une seule fonction en décide, partagée avec l'ardoise — sinon les deux
    // chemins pourraient verser la recette d'une même buvette à deux endroits.
    const supplier = await this.prisma.supplier.findUnique({
      where: { id: cart.supplierId },
      select: { name: true },
    });
    if (!supplier) throw new NotFoundException('Cart supplier no longer exists');

    let encaisseur;
    try {
      encaisseur = await resoudreCompteEncaisseur(this.prisma, cart.supplierId);
    } catch (e: unknown) {
      if (e instanceof CompteStripeIndisponible) throw new BadRequestException(e.message);
      throw e;
    }

    // Re-verify every item (in case stock changed since add)
    const view = await this.computeView(cartId);
    if (view.items.length === 0) {
      throw new BadRequestException('Ton panier est vide.');
    }
    for (const item of view.items) {
      await this.assertProductOrderable(item.productId, cart.supplierId, cart.pickupPointId);
      /**
       * ET LA QUANTITÉ, pas seulement « ce produit se commande-t-il ? ».
       *
       * Elle n'était vérifiée qu'à l'AJOUT. Entre le moment où le client
       * coche sa bière et celui où il paie, un autre peut avoir pris la
       * dernière : le paiement passait, et `decrementerStock` — qui ne
       * refuse jamais rien, l'argent étant déjà encaissé — ne faisait que
       * CONSTATER. Le client payait pour un article que personne ne lui
       * servirait.
       *
       * Le commentaire de `decrementerStock` affirmait pourtant que le
       * refus existait « au départ du paiement ». Il n'y était pas. Ici,
       * refuser ne coûte qu'un message : rien n'a encore été débité.
       */
      await this.verifierStockDisponible(
        item.productId,
        cart.pickupPointId,
        item.quantity,
        item.productName,
      );
    }
    // Même seuil que la remise fidélité : le paiement refuse en dessous, autant
    // le dire ici avec un message compréhensible plutôt que de laisser Stripe
    // renvoyer une erreur technique au dernier écran.
    if (view.totalCents < MIN_PAYABLE_CENTS) {
      throw new BadRequestException(
        `Le montant à payer doit être d’au moins ${(MIN_PAYABLE_CENTS / 100).toFixed(2)} €`,
      );
    }

    // ─── Les points sont RÉSERVÉS avant d'appeler Stripe ───────
    //
    // Le débit avait lieu à la création de la commande, donc après le paiement.
    // Des points dépensés entre-temps sur une autre commande faisaient échouer
    // cette création : le client était débité de sa carte et n'avait pas de
    // commande. Ici, un solde insuffisant ne coûte qu'un message.
    //
    // Réservé AVANT la page de paiement, jamais après : le montant que Stripe
    // va encaisser tient compte de la remise, il faut donc que les points
    // soient à nous au moment où on annonce ce montant.
    if (view.loyalty.pointsUsed > 0) {
      const event = await this.prisma.event.findUnique({
        where: { id: cart.eventId },
        select: { organizationId: true },
      });
      if (!event) throw new NotFoundException('Event not found');
      await this.loyaltyService.holdForCart({
        cartId: cart.id,
        userId: cart.userId,
        organizationId: event.organizationId,
        points: view.loyalty.pointsUsed,
      });
    }

    /**
     * ── LE STOCK EST RETENU ICI, AVANT STRIPE ─────────────────
     *
     * Il n'était que LU. Une lecture n'empêche aucun autre panier de lire la
     * même quantité : deux clients sur la dernière bière passaient tous les
     * deux le contrôle et payaient tous les deux. Passé le débit,
     * `decrementerStock` ne pouvait plus que CONSTATER — il mettait l'étagère
     * à zéro et créait la commande quand même. Le comptoir devait substituer
     * ou rembourser, devant le client.
     *
     * La retenue est ATOMIQUE et TOUT OU RIEN : c'est PostgreSQL qui arbitre
     * la dernière unité, et un panier de trois articles dont le deuxième
     * manque ne part pas avec le premier retenu.
     *
     * `stockReservedAt` empêche d'en retenir davantage quand le client
     * revient sur l'écran de paiement.
     *
     * LA MARQUE EST POSÉE EN PREMIER, ET SOUS CONDITION (audit Codex du
     * 10/11). `cart` a été lu au début de la requête : deux « Payer »
     * simultanés le voyaient tous les deux sans retenue, et retenaient tous
     * les deux — l'étagère perdait deux fois le panier. Désormais la
     * première transaction pose la marque (et verrouille la ligne) ; la
     * seconde attend, ne trouve plus de panier sans marque, et ne retient
     * rien. Si la retenue échoue, la transaction annule la marque avec elle.
     */
    if (!cart.stockReservedAt) {
      const lignes = view.items.map((it) => ({
        productId: it.productId,
        quantity: it.quantity,
      }));
      const nomsParProduit = new Map(view.items.map((it) => [it.productId, it.productName]));
      try {
        await this.prisma.$transaction(async (tx) => {
          const marque = await tx.cart.updateMany({
            where: { id: cart.id, stockReservedAt: null },
            data: { stockReservedAt: new Date() },
          });
          if (marque.count === 0) return; // un paiement simultané l'a déjà retenu
          await retenirLeStock(tx, cart.pickupPointId, lignes, (id) =>
            nomsParProduit.get(id),
          );
        });
      } catch (e: unknown) {
        // ON REND LES POINTS AVANT DE REFUSER : ils viennent d'être réservés
        // juste au-dessus, et partir en erreur sans les rendre laisserait un
        // solde bloqué sur un panier que le client va reprendre.
        if (view.loyalty.pointsUsed > 0) {
          await this.loyaltyService.releaseHoldForCart(cart.id).catch(() => undefined);
        }
        throw e;
      }
    }

    /**
     * ── LA PLACE DU CRÉNEAU EST PRISE ICI, AVANT STRIPE ───────
     *
     * Elle était prise en CRÉANT la commande, donc après l'encaissement. Un
     * créneau rempli entre-temps faisait échouer l'affectation, que
     * `OrdersService` attrapait pour garder la commande SANS créneau —
     * l'argent étant déjà encaissé. Le client avait choisi « 17h45 », l'écran
     * le lui avait répété, il avait payé, et sa commande arrivait au comptoir
     * en « dès que prête ». En rafale sur un même horaire, plusieurs clients
     * perdaient l'heure qu'ils croyaient avoir réservée sans que personne le
     * leur dise.
     *
     * Ici, refuser ne coûte qu'un message : rien n'est débité. Même
     * raisonnement que les points juste au-dessus, et que le stock.
     *
     * `slotReservedAt` empêche d'en prendre une seconde : un client qui
     * revient sur l'écran de paiement repasse par ici, et la clé
     * d'idempotence Stripe lui rend la même session. Sans ce garde, chaque
     * retour consommerait une place de plus.
     *
     * Même marque conditionnelle que le stock juste au-dessus : sans elle,
     * deux « Payer » simultanés prenaient DEUX places pour un seul client.
     * La condition porte aussi sur le créneau : si le client vient d'en
     * changer, on ne marque pas l'ancien.
     */
    if (cart.selectedSlotId && !cart.slotReservedAt) {
      const creneau = cart.selectedSlotId;
      try {
        await this.prisma.$transaction(async (tx) => {
          const marque = await tx.cart.updateMany({
            where: { id: cart.id, selectedSlotId: creneau, slotReservedAt: null },
            data: { slotReservedAt: new Date() },
          });
          if (marque.count === 0) return; // déjà prise par un paiement simultané
          await this.slotsService.reserverUnePlace(creneau, tx);
        });
      } catch (e: unknown) {
        // ON REND TOUT CE QU'ON VIENT DE PRENDRE. Les points et le stock ont
        // été retenus quelques lignes plus haut ; partir en erreur sans les
        // rendre laisserait un solde bloqué et des articles invendables sur
        // un panier que le client va reprendre.
        if (view.loyalty.pointsUsed > 0) {
          await this.loyaltyService.releaseHoldForCart(cart.id).catch(() => undefined);
        }
        await this.rendreLaRetenueDeStock(cart.id);
        if (e instanceof ConflictException || e instanceof BadRequestException) {
          throw new BadRequestException(
            'Ce créneau de retrait vient d’être complet. Choisis-en un autre — ' +
              'rien n’a été débité.',
          );
        }
        throw e;
      }
    }

    // Capture the exact unit prices that back the PaymentIntent amount.
    // These get frozen onto the CartItems — but ONLY after Stripe confirms,
    // and atomically with the CHECKOUT_PENDING transition (see below). A
    // failed Stripe call must NEVER leave an OPEN cart carrying snapshots.
    const frozenPrices = view.items.map((it) => ({
      id: it.id,
      priceSnapshotCents: it.unitPriceCents,
    }));
    // Ce sur quoi le montant envoyé à Stripe a été calculé : relu et comparé
    // sous verrou au moment de figer (audit Codex du 17/11/2026).
    const attendu: PanierAttendu = {
      lignes: view.items.map((it) => ({ id: it.id, productId: it.productId, quantity: it.quantity })),
      redeemedPoints: cart.redeemedPoints,
      selectedSlotId: cart.selectedSlotId,
      pickupPointId: cart.pickupPointId,
    };

    // ─── Stripe call (idempotent by cartId) ────────────────────
    // Performed BEFORE any DB mutation. If it throws, the cart stays OPEN
    // with live prices and no snapshot — the next /checkout recomputes the
    // total from scratch instead of reusing a stale frozen value.
    //
    // Page HÉBERGÉE par Stripe plutôt que des champs de carte dans l'app :
    // aucun numéro de carte ne traverse notre code, il n'y a pas de bibliothèque
    // native à embarquer, et la même page sert l'ardoise. Apple Pay reste
    // disponible.
    //
    // `metadata.cartId` est ce qui relie le paiement à la commande : le webhook
    // `payment_intent.succeeded` le lit pour créer l'Order. Le retirer casserait
    // la création de commande sans autre signe qu'un paiement encaissé et aucune
    // commande en cuisine.
    // Le retour se fait par le pont `/paiement/retour`, jamais directement.
    // Stripe n'accepte que du http(s) : `breakeat://` y serait refuse. Le pont
    // rebondit vers l'app quand elle est native, vers le site quand elle tourne
    // dans un navigateur.
    // OU Stripe renvoie le client apres le reglement.
    //
    // Sur le WEB, on vise directement le site : c'est deja une adresse http, il
    // n'y a rien a traduire. Passer par le pont n'apportait qu'une redirection
    // de plus -- et une dependance a `PUBLIC_API_URL`, dont l'absence renvoyait
    // le client sur `localhost` apres avoir paye.
    //
    // En NATIF, le pont reste indispensable : Stripe n'accepte que du http(s)
    // en adresse de retour, donc impossible d'y mettre `breakeat://`.
    const site = (this.config.get<string>('app.split.webUrl') ?? '').replace(/\/+$/, '');
    const retour =
      plateforme === 'native'
        ? {
            ok: `${this.apiUrl()}/paiement/retour?panier=${cart.id}&cible=app&etat=ok`,
            annule: `${this.apiUrl()}/paiement/retour?panier=${cart.id}&cible=app&etat=annule`,
          }
        : { ok: `${site}/commandes?paye=1`, annule: `${site}/panier?annule=1` };

    const metadata = {
      cartId: cart.id,
      userId: cart.userId,
      eventId: cart.eventId,
      supplierId: cart.supplierId,
      pickupPointId: cart.pickupPointId ?? '',
    };

    // ─── Le chemin du TÉLÉPHONE : aucune sortie de l'application ───
    //
    // Pas de page, pas de navigateur, pas de retour à négocier : l'app ouvre sa
    // propre feuille de paiement avec ce laissez-passer. Le webhook, lui, ne
    // voit aucune différence — c'est le même `payment_intent.succeeded` et la
    // même `metadata.cartId` qui font naître la commande.
    const clePubliable = this.config.get<string>('app.stripe.publishableKey') ?? '';
    if (plateforme === 'native' && clePubliable) {
      const intention = await this.stripe.createPaymentIntent({
        amountCents: view.totalCents,
        currency: view.currency,
        destinationAccountId: encaisseur.accountId,
        idempotencyKey: `cart_${cart.id}`,
        metadata,
        existingIntentId: cart.paymentIntentId,
      });

      await this.figerEtEngager(cart.id, frozenPrices, intention.id, attendu);
      this.logger.log(`Checkout: cart=${cart.id} → feuille native, ${view.totalCents}¢`);

      return {
        cartId: cart.id,
        mode: 'natif',
        clientSecret: intention.client_secret ?? '',
        publishableKey: clePubliable,
        amountCents: view.totalCents,
        currency: view.currency,
        status: CartStatus.CHECKOUT_PENDING,
      };
    }

    if (plateforme === 'native') {
      // Repli explicite, et dit dans le journal : sans clé publiable, la
      // feuille native ne peut pas s'ouvrir. Mieux vaut une page hébergée qu'un
      // paiement impossible — mais il faut pouvoir le lire ici, sinon le
      // symptôme (« je sors de l'app ») n'a aucune explication visible.
      this.logger.warn(
        'STRIPE_PUBLISHABLE_KEY absente : paiement par page hébergée, ' +
          'le client sortira de l’application le temps du règlement.',
      );
    }

    const session = await this.stripe.createHostedCheckout({
      amountCents: view.totalCents,
      currency: view.currency,
      destinationAccountId: encaisseur.accountId,
      productName: `Commande ${supplier.name}`,
      captureMethod: 'automatic',
      successUrl: retour.ok,
      cancelUrl: retour.annule,
      idempotencyKey: `cart_${cart.id}`,
      metadata,
    });
    const intent = {
      id:
        typeof session.payment_intent === 'string'
          ? session.payment_intent
          : (session.payment_intent?.id ?? ''),
      amount: view.totalCents,
      currency: view.currency,
      url: session.url ?? '',
    };

    await this.figerEtEngager(cart.id, frozenPrices, intent.id, attendu);

    this.logger.log(`Checkout: cart=${cart.id} → page Stripe, ${intent.amount}¢`);

    return {
      cartId: cart.id,
      mode: 'web',
      /** Adresse de la page de paiement Stripe — l'app l'ouvre, c'est tout. */
      checkoutUrl: intent.url,
      amountCents: intent.amount,
      currency: intent.currency,
      status: CartStatus.CHECKOUT_PENDING,
    };
  }

  /**
   * Fige les prix et engage le panier — en UNE transaction.
   *
   * L'empreinte des prix et le changement d'état s'écrivent ensemble. Après ce
   * commit, le panier est CHECKOUT_PENDING et son total est FIGÉ : le total de
   * la future commande en découle, même si un produit change de prix entre le
   * paiement et l'arrivée du webhook. Écrits ensemble, un panier ne peut jamais
   * être OPEN-avec-empreinte, et `computeView()` ne fait confiance aux
   * empreintes qu'une fois le panier sorti de OPEN.
   *
   * Partagé par les deux chemins de paiement : la feuille native et la page
   * hébergée doivent laisser le panier dans le MÊME état, sans quoi la commande
   * naîtrait différemment selon l'appareil du client.
   */
  private async figerEtEngager(
    cartId: string,
    prixFiges: { id: string; priceSnapshotCents: number }[],
    paymentIntentId: string,
    attendu: PanierAttendu,
  ): Promise<void> {
    /**
     * LE PANIER FIGÉ EST CELUI QUI A ÉTÉ CHIFFRÉ (audit Codex du 17/11/2026).
     *
     * Entre le calcul du total et ce point, Stripe a été appelé — plusieurs
     * centaines de millisecondes pendant lesquelles le panier restait OUVERT.
     * Une modification arrivée là (double appui sur « Payer », second
     * appareil) changeait les lignes sans changer le montant : le webhook
     * refusait ensuite la commande, et le client était débité sans commande.
     *
     * On verrouille la ligne, on relit, on compare. Différent : on ne fige
     * rien, on rend ce qui vient d'être retenu, et le client recommence —
     * rien n'a été débité, la feuille de paiement ne s'est pas ouverte.
     */
    const identique = await this.prisma.$transaction(async (tx) => {
      await tx.cart.updateMany({
        where: { id: cartId, status: { in: [CartStatus.OPEN, CartStatus.CHECKOUT_PENDING] } },
        data: { updatedAt: new Date() },
      });
      const actuel = await tx.cart.findUniqueOrThrow({
        where: { id: cartId },
        select: {
          redeemedPoints: true,
          selectedSlotId: true,
          pickupPointId: true,
          items: { select: { id: true, productId: true, quantity: true } },
        },
      });
      if (!memeContenu(actuel, attendu)) return false;

      for (const fp of prixFiges) {
        await tx.cartItem.update({
          where: { id: fp.id },
          data: { priceSnapshotCents: fp.priceSnapshotCents },
        });
      }
      await tx.cart.update({
        where: { id: cartId },
        data: { status: CartStatus.CHECKOUT_PENDING, paymentIntentId },
      });
      return true;
    });

    if (identique) return;

    // L'intention reste attachée au panier : la prochaine tentative la
    // reprend et l'ajuste au nouveau montant (`existingIntentId`), au lieu
    // d'en rouvrir une sous la même clé d'idempotence — refusée par Stripe
    // pour un montant différent.
    await this.prisma.cart.update({ where: { id: cartId }, data: { paymentIntentId } });
    await this.loyaltyService.releaseHoldForCart(cartId).catch(() => undefined);
    // Ce qui a été RETENU, c'est le contenu chiffré — pas le contenu modifié.
    // Chaque marque est reprise sous condition : une modification concurrente
    // qui l'aurait déjà rendue (`remplacerLesArticles`, `choisirCreneau`) ne
    // la fait pas rendre deux fois.
    const stock = await this.prisma.cart.updateMany({
      where: { id: cartId, stockReservedAt: { not: null } },
      data: { stockReservedAt: null },
    });
    if (stock.count > 0) {
      await rendreLeStock(this.prisma, attendu.pickupPointId, attendu.lignes);
    }
    if (attendu.selectedSlotId) {
      const place = await this.prisma.cart.updateMany({
        where: { id: cartId, selectedSlotId: attendu.selectedSlotId, slotReservedAt: { not: null } },
        data: { slotReservedAt: null },
      });
      if (place.count > 0) await this.slotsService.libererUnePlace(attendu.selectedSlotId);
    }
    this.logger.warn(`Panier ${cartId} modifié pendant le paiement : rien n'est figé, tout est rendu.`);
    throw new ConflictException(
      'Ton panier a changé pendant le paiement. Vérifie-le et recommence — rien n’a été débité.',
    );
  }

  /**
   * PHASE 20 — le client choisit combien de points utiliser sur son panier.
   *
   * On enregistre une INTENTION (nombre de points), pas un montant : la valeur
   * du point peut changer côté club, et le plafonnement dépend du sous-total.
   * Le calcul réel est refait à chaque lecture du panier, puis figé à la commande.
   */
  async setRedeemedPoints(cartId: string, userId: string, points: number): Promise<CartWithTotals> {
    if (!Number.isInteger(points) || points < 0) {
      throw new BadRequestException('points doit être un entier positif ou nul');
    }
    const cart = await this.requireOwnership(cartId, userId);
    if (cart.status !== CartStatus.OPEN) {
      throw new BadRequestException('Ce panier n’est plus modifiable');
    }

    const event = await this.prisma.event.findUnique({
      where: { id: cart.eventId },
      select: { venueId: true, organizationId: true },
    });
    if (!event) throw new NotFoundException('Event not found');

    const config = await this.loyaltyService.getConfigForVenue(event.venueId);
    if (!config.enabled && points > 0) {
      throw new BadRequestException("Le programme de fidélité n'est pas actif sur ce lieu");
    }
    if (points > 0) {
      const balance = await this.loyaltyService.getBalance(userId, event.organizationId);
      if (points > balance) {
        throw new BadRequestException(`Solde insuffisant : ${balance} point(s) disponible(s)`);
      }
    }

    await this.modifierSiOuvert(cartId, (tx) =>
      tx.cart.update({ where: { id: cartId }, data: { redeemedPoints: points } }),
    );
    return this.computeView(cartId);
  }

  // ─── Internals ───────────────────────────────────────────────

  /**
   * Computes the read-model view: cart + items + totals.
   * Prices are read live from Product — never trusted from the cart row.
   */
  /**
   * Comptoir à utiliser quand le client n'en a pas désigné.
   *
   * Priorité à celui de SA buvette : un lieu peut en avoir plusieurs, et
   * envoyer la commande au mauvais comptoir vaut à peine mieux que de la
   * refuser. À défaut, un comptoir de l'événement — cas d'un lieu qui n'en
   * déclare qu'un pour tout le monde.
   *
   * Renvoie null quand le club n'en a créé aucun : le paiement refusera alors
   * avec un message qui dit quoi faire, plutôt que de deviner.
   */
  private async premierPointDeRetrait(dto: {
    eventId: string;
    supplierId: string;
  }): Promise<string | null> {
    const deLaBuvette = await this.prisma.pickupPoint.findFirst({
      where: {
        eventId: dto.eventId,
        supplierId: dto.supplierId,
        status: PickupPointStatus.ACTIVE,
      },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    });
    if (deLaBuvette) return deLaBuvette.id;

    const duLieu = await this.prisma.pickupPoint.findFirst({
      where: { eventId: dto.eventId, status: PickupPointStatus.ACTIVE },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    });
    return duLieu?.id ?? null;
  }

  /**
   * L'adresse publique de cette API, telle que Stripe doit la rappeler.
   *
   * Deduite de `PUBLIC_API_URL` si elle est fournie, sinon de l'adresse du
   * site (meme machine en production). Sans elle, `success_url` pointerait sur
   * `localhost` et le client resterait bloque sur la page de Stripe apres avoir
   * paye — le garde-fou de demarrage signale deja ce cas.
   */
  private apiUrl(): string {
    // Pas de repli calcule depuis l'adresse du site : le site vit sur Vercel,
    // l'API sur Railway. Un repli devinerait une adresse fausse, et l'erreur ne
    // se verrait qu'apres un vrai paiement. La config porte deja son defaut de
    // developpement, et le demarrage signale son absence en production.
    return this.config.get<string>('app.publicApiUrl') ?? '';
  }

  /**
   * La commande nee d'un panier — ou rien, si le paiement n'est pas encore
   * arrive jusqu'a nous.
   *
   * L'app appelle cette route en boucle courte au retour de la page de
   * paiement. Elle ne connait que l'id du panier : le PaymentIntent est cree
   * par Stripe et ne redescend jamais au client.
   *
   * `null` n'est PAS une erreur. Entre le moment ou le client voit « paiement
   * accepte » et celui ou notre webhook a cree la commande, il s'ecoule le plus
   * souvent moins d'une seconde — mais parfois davantage. Repondre 404 ferait
   * afficher une erreur pour un simple decalage.
   */
  async commandeDuPanier(cartId: string, userId: string) {
    await this.requireOwnership(cartId, userId);
    const order = await this.prisma.order.findUnique({
      where: { cartId },
      select: {
        id: true,
        publicOrderNumber: true,
        dailyNumber: true,
        totalCents: true,
        status: true,
        slot: { select: { startAt: true } },
        supplierId: true,
      },
    });
    if (!order) return { pret: false as const, order: null };

    const buvette = await this.prisma.supplier.findUnique({
      where: { id: order.supplierId },
      select: { name: true, planUrl: true },
    });
    return {
      pret: true as const,
      order: {
        id: order.id,
        publicOrderNumber: order.publicOrderNumber,
        // Le numéro court, celui qu'on crie au comptoir. Il était lu en base
        // et jeté ici : l'écran de confirmation et la Live Activity n'avaient
        // que la référence longue à afficher, d'où « BE-00000005 » au lieu de
        // « N° 5 ».
        dailyNumber: order.dailyNumber,
        totalCents: order.totalCents,
        status: order.status,
        supplierName: buvette?.name ?? null,
        pickupPlanUrl: buvette?.planUrl ?? null,
        slotStartAt: order.slot?.startAt?.toISOString() ?? null,
      },
    };
  }

  /**
   * Le créneau de retrait choisi par le client.
   *
   * Il ne vivait QUE dans l'application : le client choisissait « 17h45 »,
   * l'écran le lui répétait, et la commande naissait sans créneau. Le comptoir
   * ignorait donc l'heure demandée, et chaque commande s'affichait « Retrait
   * dès que prête ». Un service de click & collect qui perd l'heure de retrait
   * ne rend plus le service pour lequel on l'utilise.
   *
   * Le créneau est vérifié contre l'ÉVÉNEMENT du panier : accepter un
   * identifiant quelconque laisserait réserver une place chez un autre club.
   */
  async choisirCreneau(cartId: string, userId: string, slotId: string | null) {
    const cart = await this.requireOwnership(cartId, userId);

    /**
     * UN PANIER EN COURS DE PAIEMENT NE CHANGE PLUS DE CRÉNEAU (audit Codex
     * du 10/11). Les articles l'exigeaient déjà (`requireEditable`), pas
     * l'horaire : un client pouvait payer pour « 17h45 » puis basculer le
     * panier sur « 18h30 » pendant que Stripe encaissait. La commande partait
     * sur un créneau dont la place n'avait jamais été prise.
     */
    this.requireEditable(cart.status);

    if (slotId) {
      // Le créneau doit être OUVERT : c'est un CHOIX du client, pas un
      // rattachement décidé au comptoir.
      await assertCreneauCompatible(this.prisma, slotId, cart, true);
    }

    /**
     * ── CHANGER DE CRÉNEAU REND LA PLACE DE L'ANCIEN ───────────
     *
     * Le paiement prend la place avant Stripe. Si le client revient en
     * arrière et choisit un autre horaire, la place du PREMIER resterait
     * tenue pour toujours — personne ne l'occuperait, et le créneau
     * paraîtrait complet alors qu'il est vide.
     *
     * On ne rend rien quand il repose le MÊME créneau : ce n'est pas un
     * changement, et rendre puis reprendre ouvrirait une fenêtre où
     * quelqu'un d'autre peut le prendre.
     *
     * SOUS VERROU, ET RELU SOUS VERROU. Le panier lu plus haut peut dater
     * d'avant qu'un paiement simultané ait pris la place : décider sur lui
     * ferait effacer `slotReservedAt` sans rendre la place — perdue pour la
     * soirée. Le verrou attend la fin de la réservation du paiement (qui
     * verrouille la même ligne), puis on décide sur l'état réel.
     */
    await this.prisma.$transaction(async (tx) => {
      // Le verrou : une écriture sur la ligne, qui attend celle du paiement.
      // (Pas de `SELECT … FOR UPDATE` brut : l'identifiant est un `uuid` en
      // base, et la comparaison au texte envoyé échouait.) La lecture qui
      // suit, en READ COMMITTED, voit alors l'état validé le plus récent.
      await tx.cart.update({ where: { id: cartId }, data: { updatedAt: new Date() } });
      const actuel = await tx.cart.findUniqueOrThrow({
        where: { id: cartId },
        select: { status: true, selectedSlotId: true, slotReservedAt: true },
      });
      this.requireEditable(actuel.status);

      if (actuel.slotReservedAt && actuel.selectedSlotId && actuel.selectedSlotId !== slotId) {
        await this.slotsService.libererUnePlace(actuel.selectedSlotId, tx);
      }

      await tx.cart.update({
        where: { id: cartId },
        data: {
          selectedSlotId: slotId,
          // La nouvelle place sera prise au paiement. Garder la date ferait
          // croire qu'elle l'est déjà, et la commande partirait sans l'avoir
          // comptée : un créneau accepterait alors plus de monde que sa
          // capacité.
          ...(actuel.selectedSlotId !== slotId && { slotReservedAt: null }),
        },
      });
    });
    return { cartId, selectedSlotId: slotId };
  }

  async computeView(cartId: string): Promise<CartWithTotals> {
    const cart = await this.prisma.cart.findUnique({
      where: { id: cartId },
      include: {
        items: {
          include: { product: true },
          orderBy: { createdAt: 'asc' },
        },
        // PHASE 20 — le programme de fidélité est configuré sur le LIEU, le
        // solde est porté par l'ORGANISATION : on remonte les deux via l'événement.
        event: { select: { venueId: true, organizationId: true } },
      },
    });
    if (!cart) throw new NotFoundException('Cart not found');

    let subtotal = 0;
    const items = cart.items.map((it) => {
      // A snapshot is only authoritative once the cart has LEFT the OPEN
      // state (i.e. a checkout succeeded and froze it inside the
      // CHECKOUT_PENDING transaction). While OPEN we ALWAYS read the live
      // product price, so a stray/leftover snapshot can never surface a
      // stale total on a re-opened or retried cart.
      const unitPrice =
        cart.status === CartStatus.OPEN
          ? it.product.price
          : (it.priceSnapshotCents ?? it.product.price);
      const lineTotal = unitPrice * it.quantity;
      subtotal += lineTotal;
      return {
        id: it.id,
        productId: it.productId,
        productName: it.product.name,
        unitPriceCents: unitPrice,
        quantity: it.quantity,
        lineTotalCents: lineTotal,
      };
    });

    // PHASE 20 — remise fidélité. Recalculée à chaque lecture (et non figée sur
    // le panier) : le club peut changer la valeur du point, et le plafonnement
    // dépend du sous-total, qui bouge quand le client modifie son panier.
    const config = await this.loyaltyService.getConfigForVenue(cart.event.venueId);
    const balance = config.enabled
      ? await this.loyaltyService.getBalance(cart.userId, cart.event.organizationId)
      : 0;
    // On ne peut pas dépenser plus que le solde réel, même si le panier porte
    // une intention plus ancienne (points déjà utilisés ailleurs entre-temps).
    const requested = Math.min(cart.redeemedPoints, balance);
    const { pointsUsed, discountCents } = this.loyaltyService.discountForPoints(
      requested,
      subtotal,
      config,
    );

    return {
      id: cart.id,
      userId: cart.userId,
      eventId: cart.eventId,
      supplierId: cart.supplierId,
      pickupPointId: cart.pickupPointId,
      status: cart.status,
      expiresAt: cart.expiresAt,
      items,
      subtotalCents: subtotal,
      totalCents: subtotal - discountCents, // V1: pas de taxe/frais, remise fidélité seulement
      currency: 'eur',
      loyalty: {
        enabled: config.enabled,
        balance,
        pointsUsed,
        discountCents,
        pointValueCents: config.pointValueCents,
      },
    };
  }

  /**
   * Ensures the cart exists and is owned by the caller.
   * Returns the raw cart row for downstream checks.
   */
  private async requireOwnership(cartId: string, userId: string) {
    const cart = await this.prisma.cart.findUnique({ where: { id: cartId } });
    if (!cart) throw new NotFoundException('Cart not found');
    if (cart.userId !== userId) throw new ForbiddenException('You do not own this cart');
    return cart;
  }

  private requireEditable(status: CartStatus): void {
    if (status !== CartStatus.OPEN) {
      throw new BadRequestException(`Cart is ${status} and cannot be modified`);
    }
  }

  /**
   * ÉCRIT SUR LE PANIER SEULEMENT S'IL EST ENCORE OUVERT — sous verrou (audit
   * Codex du 17/11/2026).
   *
   * `requireEditable` lit le statut AVANT d'écrire : une modification lue
   * « ouvert » pouvait s'écrire APRÈS que le paiement eut figé le panier. Le
   * montant envoyé à Stripe ne correspondait plus aux lignes, le webhook
   * refusait la commande — et le client était débité sans commande.
   *
   * Ici la ligne du panier est verrouillée par une écriture conditionnelle
   * (`status = OPEN`) dans la même transaction que la modification : elle
   * attend un paiement qui fige en même temps, puis refuse s'il est passé.
   * L'autre moitié de la règle est dans `figerEtEngager`, qui compare.
   */
  private async modifierSiOuvert<T>(
    cartId: string,
    ecrire: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return this.prisma.$transaction(async (tx) => {
      const verrou = await tx.cart.updateMany({
        where: { id: cartId, status: CartStatus.OPEN },
        data: { updatedAt: new Date() },
      });
      if (verrou.count === 0) {
        throw new BadRequestException(
          'Ton paiement est en cours : le panier ne se modifie plus.',
        );
      }
      return ecrire(tx);
    });
  }

  /**
   * Phase 14.4 — throws 403 if the cart owner no longer has access to a PRIVATE
   * event (e.g. removed from the gating group). PUBLIC events always pass.
   */
  /**
   * UN LIEU PASSÉ À FLAIX NE PREND PLUS DE COMMANDE BREAK EAT.
   *
   * `flaixEnabled` ne vivait que dans l'écran de découverte : il décidait où
   * l'application EMMÈNE le client, et nulle part le serveur ne refusait. Une
   * version ancienne de l'app, un écran resté ouvert, un appel direct — et un
   * panier Break Eat s'ouvrait sur un lieu dont le club ne tient plus ni la
   * carte ni les prix. Le client payait des produits que personne ne lui
   * servirait.
   *
   * ── POURQUOI AUSSI AU PAIEMENT, ET PAS SEULEMENT À L'OUVERTURE ──
   *
   * Le garde ne vivait qu'à la création du panier. Un client qui ouvre son
   * panier à 20h00, un club qui bascule à 20h02, un paiement à 20h04 : Break
   * Eat encaissait pour une carte que le club ne tient plus, et la commande
   * tombait dans un comptoir que personne ne regarde — le personnel est passé
   * sur Flaix. Les cinq minutes de péremption bornent la fenêtre, elles ne la
   * ferment pas.
   *
   * ── ET POURQUOI PAS DANS LE WEBHOOK ────────────────────────
   *
   * Passé le débit, on CONSTATE, on ne refuse plus — c'est la règle de toute
   * la création de commande (cf. `decrementerStock`). Un lieu basculé entre la
   * page de paiement et le webhook donne une commande honorée, et le club la
   * sert : refuser laisserait un client débité sans rien. Ne pas ajouter ce
   * garde là-bas.
   *
   * LA MÊME RÈGLE QUE L'APP, PAS PLUS LARGE. Un lieu basculé dont AUCUN match
   * ne porte encore de lien garde son parcours Break Eat : c'est ce qui permet
   * au club de préparer sa saison sans couper sa vente. C'est tout l'objet de
   * `modeDeCommande` — la première version refusait dès qu'UN événement du
   * lieu portait un lien, même un match joué six mois plus tôt, et une vieille
   * adresse oubliée coupait la vente d'un club dont aucune rencontre du moment
   * n'était joignable chez Flaix.
   */
  private async assertEncoreSurBreakEat(eventId: string): Promise<void> {
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
      select: {
        venue: {
          select: {
            flaixEnabled: true,
            ordersOpenAt: true,
            timezone: true,
            // TOUS les événements du lieu, pas seulement celui qu'on ouvre :
            // le mode se décide sur l'ensemble. Bornés aux colonnes que
            // `fenetreDeCommande` lit.
            events: {
              select: {
                id: true,
                name: true,
                startAt: true,
                endAt: true,
                status: true,
                isPermanentContainer: true,
                flaixOrderUrl: true,
                // L'heure d'ouverture donnée par Flaix pour CET événement (25/11/2026).
                ordersOpenAt: true,
                clickCollectIndisponible: true,
                flaixCommandeFermeeLe: true,
              },
            },
          },
        },
      },
    });

    const lieu = event?.venue;
    if (!lieu) return;

    const mode = modeDeCommande(lieu, lieu.events, new Date(), {
      heure: lieu.ordersOpenAt,
      timezone: lieu.timezone ?? 'Europe/Paris',
    });
    if (mode !== 'break-eat') {
      throw new BadRequestException(
        'La commande de ce lieu passe par Flaix — mets à jour l’application.',
      );
    }
  }

  /** Le club a pu être suspendu entre la création du panier et le paiement. */
  private async assertOrganisationEncoreOuverte(eventId: string): Promise<void> {
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
      select: { organizationId: true },
    });
    if (event) await assertOrganisationOuverte(this.prisma, event.organizationId);
  }

  private async assertEventStillAccessible(eventId: string, userId: string): Promise<void> {
    if (!(await this.groups.canAccessEvent(eventId, userId))) {
      throw new ForbiddenException('You no longer have access to this private event');
    }
  }

  /**
   * Validates that the product belongs to the cart's supplier, is ACTIVE,
   * fits its time-window, and has stock available at the chosen pickup point (or global).
   */
  private async assertProductOrderable(
    productId: string,
    supplierId: string,
    pickupPointId: string | null,
  ): Promise<void> {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });
    if (!product) throw new NotFoundException('Product not found');
    if (product.supplierId !== supplierId) {
      throw new BadRequestException('Product does not belong to this cart supplier');
    }
    if (product.status !== ProductStatus.ACTIVE) {
      throw new BadRequestException(`Product is ${product.status} — not orderable`);
    }
    const now = new Date();
    if (product.availableFrom && product.availableFrom > now) {
      throw new BadRequestException('Product is not available yet');
    }
    if (product.availableUntil && product.availableUntil < now) {
      throw new BadRequestException('Product availability window has ended');
    }

    // Stock lookup: per-pickup-point first, fall back to global.
    //
    // ABSENCE de ligne de stock = produit NON SUIVI, donc commandable.
    //
    // L'inverse bloquait tout : ni la création d'un produit, ni l'assistant de
    // démarrage ne posent de ligne de stock, si bien qu'AUCUN produit créé par
    // le parcours normal n'était commandable. Le client se voyait refuser son
    // panier avec « No stock entry configured for this product » — un message
    // qui décrit une table vide, pas un problème qu'il puisse résoudre.
    //
    // Le suivi de stock devient donc explicite : une buvette qui vend des
    // nachos à un match n'en fait pas, et n'a pas à en déclarer pour vendre.
    // Celle qui en veut crée la ligne, et les contrôles ci-dessous s'appliquent.
    // Aucune ligne = aucune intention de suivre.
    //
    // `assertCumulativeQuantityWithinStock` traitait déjà l'absence ainsi
    // (`if (!stock) return`) : les deux contrôles se contredisaient dans le
    // même fichier.
    const stock = await this.resolveStock(productId, pickupPointId);
    if (!stock) return;

    if (!stock.isAvailable) {
      throw new BadRequestException('Product is currently unavailable');
    }
    if (stock.quantity <= 0) {
      throw new BadRequestException('Product is out of stock');
    }
  }

  /**
   * After upsert/update, verify that the total cart quantity for this product
   * does not exceed the resolved stock.quantity. Roll back on overage.
   */
  /**
   * REFUSER SANS RIEN CHANGER.
   *
   * L'ancienne version écrivait la quantité demandée, la ramenait au stock,
   * PUIS levait une erreur. Le client voyait donc un échec — et son panier
   * avait changé quand même, à une valeur qu'il n'avait pas demandée.
   *
   * Le commentaire d'alors portait l'hésitation en toutes lettres : « Cap is
   * friendlier? ». La question n'avait jamais été tranchée, et le code faisait
   * les deux : la mutation du plafonnement, le signal du refus.
   *
   * Pour quelqu'un qui commande dix bières pour son rang et repart avec
   * trois sans l'avoir vu, ce n'est pas « plus aimable » : c'est une commande
   * à laquelle il n'a pas consenti, et qu'il découvrira au comptoir.
   *
   * On vérifie donc AVANT d'écrire, et on refuse en disant ce qui reste —
   * le client décide s'il veut ces trois-là. **La réponse correspond
   * toujours à l'état du panier.**
   *
   * Cette garde reste une COURTOISIE, pas une réservation : le stock peut
   * changer entre le panier et le paiement. Ce qui protège réellement
   * l'inventaire est le décrément conditionnel, dans la transaction de
   * commande.
   */
  /**
   * REND LES ARTICLES RETENUS PAR UN PANIER, s'il en retenait.
   *
   * Appelé sur TOUS les chemins où la retenue n'a plus d'objet : paiement
   * refusé, panier périmé, contenu modifié, créneau complet. Chacun de ces
   * chemins est déjà un échec ou un changement — on ne le transforme pas en
   * erreur serveur pour un stock mal rendu, on journalise.
   */
  private async rendreLaRetenueDeStock(cartId: string): Promise<void> {
    try {
      const panier = await this.prisma.cart.findUnique({
        where: { id: cartId },
        select: {
          pickupPointId: true,
          stockReservedAt: true,
          items: { select: { productId: true, quantity: true } },
        },
      });
      if (!panier?.stockReservedAt) return;

      await rendreLeStock(this.prisma, panier.pickupPointId, panier.items);
      await this.prisma.cart.update({
        where: { id: cartId },
        data: { stockReservedAt: null },
      });
      this.logger.log(`Panier ${cartId} : articles retenus rendus.`);
    } catch (e: unknown) {
      this.logger.warn(
        `Panier ${cartId} : retenue de stock non rendue (${String(e)}) — ` +
          `quelques articles resteront invendables jusqu'a correction.`,
      );
    }
  }

  /**
   * `nom` SERT À DIRE QUOI AJUSTER.
   *
   * Le message disait « Il n'en reste que 1 » sans nommer le produit. Sur un
   * panier à plusieurs lignes, le client ne pouvait pas savoir lequel poser —
   * il voyait un refus et devait deviner. Facultatif : les appelants qui ont
   * le nom sous la main le passent, les autres gardent l'ancien message.
   */
  private async verifierStockDisponible(
    productId: string,
    pickupPointId: string | null,
    quantiteVoulue: number,
    nom?: string,
  ): Promise<void> {
    const stock = await this.resolveStock(productId, pickupPointId);
    // Pas de stock déclaré : `assertProductOrderable` a déjà tranché.
    if (!stock) return;

    // Un stock à zéro n'arrive jamais jusqu'ici : `assertProductOrderable`
    // l'a déjà refusé, plus haut, avec son propre message. Ne pas écrire de
    // branche pour ce cas — elle ne s'exécuterait jamais, et donnerait à
    // croire qu'elle protège de quelque chose.
    // DISPONIBLE, et non ce qui est sur l'étagère : une partie peut être
    // déjà retenue par des paiements en cours. Lire `quantity` seul laissait
    // composer un panier sur du stock déjà promis à quelqu'un d'autre.
    const reste = disponible(stock);
    if (quantiteVoulue > reste) {
      throw new BadRequestException(
        `${nom ? `« ${nom} » : il` : 'Il'} n’en reste que ${reste}. ` +
          `Ton panier n’a pas été modifié.`,
      );
    }
  }

  private async resolveStock(productId: string, pickupPointId: string | null) {
    if (pickupPointId) {
      const perPoint = await this.prisma.stock.findFirst({
        where: { productId, pickupPointId },
      });
      if (perPoint) return perPoint;
    }
    // fall back to global stock
    return this.prisma.stock.findFirst({
      where: { productId, pickupPointId: null },
    });
  }

  private async assertPickupPointCompatible(
    pickupPointId: string,
    eventId: string,
    supplierId: string,
    venueId: string,
  ): Promise<void> {
    // La règle vit dans `retrait-compatible.ts`, partagée avec le webhook
    // Flaix — qui écrivait ces mêmes identifiants sans rien vérifier.
    await assertPointDeRetraitCompatible(this.prisma, pickupPointId, {
      eventId,
      supplierId,
      venueId,
    });
  }
}
