import { ForbiddenException, Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import { LiveActivityStatus, OrderStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { ApnsService } from './apns.service';
import { CANAL_COMMANDES, ExpoPushService } from '../notifications/expo-push.service';

import { PushTokensService } from '../notifications/push-tokens.service';
import { Cron, CronExpression } from '@nestjs/schedule';
import { dateDePeremption } from './peremption';

/**
 * État affiché par la Live Activity.
 *
 * ⚠️ Ce contrat doit rester IDENTIQUE au `ContentState` Swift de l'extension
 * (mêmes clés, mêmes types) : iOS ignore silencieusement une mise à jour dont
 * la charge utile ne se décode pas.
 */
export interface LiveActivityContentState {
  /** Statut destiné à l'AFFICHAGE (≠ OrderStatus, cf. mapWidgetStatus). */
  status: WidgetStatus;
  /** Libellé prêt à afficher, calculé côté serveur (une seule source de vérité). */
  statusLabel: string;
  orderNumber: string;
  pickupPoint: string | null;
  /** ISO 8601, ou null si aucune estimation disponible. */
  estimatedReadyAt: string | null;
  /** Créneau de retrait (ISO), quand la commande en a un. */
  slotStartAt: string | null;
  slotEndAt: string | null;
  /** Horodatage de la mise à jour — permet à l'app d'ignorer un message tardif. */
  updatedAt: string;
  /**
   * Le client a-t-il annoncé sa présence au comptoir ?
   *
   * Porté par l'état plutôt que déduit côté widget : c'est ce qui fait
   * disparaître le bouton « Je suis au comptoir » et le remplace par une
   * confirmation, sans que l'extension ait à interroger quoi que ce soit.
   */
  customerArrived: boolean;
  /**
   * Produits que le comptoir n'a pas pu servir, prêts à afficher (« 1× Bière »).
   * Vide si rien ne manque.
   *
   * OPTIONNEL côté Swift : une app plus ancienne ignore la clé, et voit tout de
   * même le libellé « Produit manquant » porté par `statusLabel`.
   */
  missingItems: string[];
}

/**
 * Le libellé qui remplace l'étape quand le comptoir signale un manque.
 *
 * Court : sur l'écran verrouillé il tient sur une ligne, là où « Produit
 * manquant · passez au comptoir » était tronqué. La consigne (« rendez-vous au
 * point de retrait ») a sa propre ligne dans le widget.
 */
const LIBELLE_MANQUANT = 'Produit manquant';

/** Au-delà, un « créneau » n'est pas une heure de retrait mais une journée. */
const CRENEAU_UTILE_MAX_MS = 12 * 60 * 60 * 1000;

type CreneauDate = { kind: string; startAt: Date; endAt: Date };

/**
 * Le créneau vaut-il une « heure de retrait prévue » ?
 *
 * Non pour un retrait IMMÉDIAT, ni pour un créneau qui couvre la journée : un
 * lieu permanent génère chaque jour un créneau « immédiat » de 00:00 à 24:00, et
 * le widget annonçait « Retrait prévu à 00:00 » — une heure fausse, qui laissait
 * croire à un rendez-vous à minuit.
 */
export function creneauAffichable(slot: CreneauDate | null | undefined): slot is CreneauDate {
  if (!slot || slot.kind === 'IMMEDIATE') return false;
  return slot.endAt.getTime() - slot.startAt.getTime() < CRENEAU_UTILE_MAX_MS;
}

/**
 * Statuts d'AFFICHAGE de la Live Activity.
 *
 * Volontairement distincts de `OrderStatus` : Break Eat ne doit pas se doter
 * d'une seconde machine à états. `DELAYED` n'existe pas côté commande — c'est
 * une information de présentation, portée par un événement Flaix.
 */
export type WidgetStatus =
  | 'CREATED'
  | 'PREPARING'
  | 'READY'
  | 'DELAYED'
  | 'COLLECTED'
  | 'CANCELLED';

const WIDGET_LABELS: Record<WidgetStatus, string> = {
  // « Commande envoyée » (04/12/2026) : « reçue » se lisait « j'ai reçu ma
  // commande » (Rémi). Même mot que le ticket (« Envoyée »).
  CREATED: 'Commande envoyée',
  PREPARING: 'En préparation',
  READY: 'Commande prête',
  DELAYED: 'Léger retard',
  COLLECTED: 'Commande récupérée',
  CANCELLED: 'Commande annulée',
};

/** Statuts de commande qui closent définitivement la Live Activity. */
const TERMINAL_ORDER_STATUSES: OrderStatus[] = [
  OrderStatus.PICKED_UP,
  OrderStatus.COMPLETED,
  OrderStatus.CANCELLED,
  OrderStatus.RECOVERED,
];

/** Combien de temps l'activité reste visible après la fin (Apple plafonne à 4 h). */
const DISMISS_AFTER_MS = 60 * 1000;

/**
 * LiveActivityService — cycle de vie des Live Activities iOS.
 *
 * Deux sources d'événements alimentent le MÊME pipeline :
 *  1. les transitions de commande Break Eat (board opérateur) — actif aujourd'hui ;
 *  2. les webhooks Flaix — dès que le contrat Flaix existera.
 * En aval, le code est identique : construire un `ContentState` et pousser via APNs.
 *
 * Isolation stricte : toute écriture déclenchée par le client vérifie le
 * triplet (activité, commande, utilisateur). Une commande ne peut donc jamais
 * mettre à jour la Live Activity d'une autre commande, ni d'un autre client.
 */
/** Le bail d'une annonce « prête » en cours d'envoi. */
const BAIL_ANNONCE_MS = 2 * 60 * 1000;
/** Au-delà, on renonce : un appareil injoignable ne le deviendra pas. */
const ESSAIS_ANNONCE_MAX = 5;

@Injectable()
export class LiveActivityService {
  /** Un seul rattrapage à la fois sur cette réplique. */
  private rattrapageEnCours = false;
  private readonly logger = new Logger(LiveActivityService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly apns: ApnsService,
    // Facultatifs : sans eux (doublures de test), « prête » ne passe que par
    // la Live Activity. En production, le module les fournit toujours.
    @Optional() private readonly expoPush?: ExpoPushService,
    @Optional() private readonly pushTokens?: PushTokensService,
  ) {}

  // ─── Enregistrement / cycle de vie côté app ─────────────────

  /**
   * L'app vient de démarrer une Live Activity : elle enregistre son identifiant
   * et le token push associé.
   *
   * Idempotent sur `(orderId, activityId)` : un rappel (rotation de token,
   * relance de l'app) met à jour la ligne existante au lieu d'en créer une
   * seconde pour la même activité.
   */
  async register(params: {
    userId: string;
    orderId: string;
    activityId: string;
    pushToken: string;
  }) {
    const order = await this.prisma.order.findUnique({
      where: { id: params.orderId },
      select: { id: true, userId: true, status: true },
    });
    if (!order) throw new NotFoundException('Order not found');
    // Le client ne peut créer une activité que pour SA commande.
    if (order.userId !== params.userId) {
      throw new ForbiddenException('You do not own this order');
    }

    const activity = await this.prisma.liveActivity.upsert({
      where: {
        orderId_activityId: { orderId: params.orderId, activityId: params.activityId },
      },
      update: { pushToken: params.pushToken, status: LiveActivityStatus.ACTIVE },
      create: {
        userId: params.userId,
        orderId: params.orderId,
        activityId: params.activityId,
        pushToken: params.pushToken,
      },
    });

    this.logger.log(`Live Activity enregistrée pour la commande ${params.orderId}`);
    return activity;
  }

  /**
   * L'app signale la fin d'une activité (l'utilisateur l'a balayée, ou iOS l'a
   * close). On arrête d'émettre : inutile de pousser vers une activité morte.
   */
  async unregister(params: { userId: string; activityId: string }) {
    const activity = await this.prisma.liveActivity.findFirst({
      where: { activityId: params.activityId, userId: params.userId },
    });
    if (!activity) {
      // Une Live Activity de commande FLAIX (24/11/2026) : l'app ne fait pas
      // la différence au moment de la fin, la route est la même.
      const flaix = await this.prisma.liveActivityFlaix.findFirst({
        where: { activityId: params.activityId, userId: params.userId },
      });
      if (!flaix) throw new NotFoundException('Live Activity not found');
      return this.prisma.liveActivityFlaix.update({
        where: { id: flaix.id },
        data: { status: LiveActivityStatus.ENDED, endedAt: new Date() },
      });
    }

    return this.prisma.liveActivity.update({
      where: { id: activity.id },
      data: { status: LiveActivityStatus.ENDED, endedAt: new Date() },
    });
  }

  // ─── Construction de l'état affiché ─────────────────────────

  /**
   * Traduit un statut de commande Break Eat en statut d'affichage.
   * `DELAYED` n'en fait pas partie : il ne peut venir que d'un événement Flaix.
   */
  mapWidgetStatus(status: OrderStatus): WidgetStatus {
    switch (status) {
      case OrderStatus.PAID:
      case OrderStatus.ACCEPTED:
        return 'CREATED';
      case OrderStatus.PREPARING:
        return 'PREPARING';
      case OrderStatus.READY:
        return 'READY';
      case OrderStatus.PICKED_UP:
      case OrderStatus.COMPLETED:
        return 'COLLECTED';
      case OrderStatus.CANCELLED:
      case OrderStatus.RECOVERED:
        return 'CANCELLED';
      default:
        return 'CREATED';
    }
  }

  /**
   * Flaix INFORME, mais ne DÉPASSE PAS le comptoir.
   *
   * `buildContentState` prenait le statut de Flaix tel quel :
   * `overrideStatus ?? mapWidgetStatus(order.status)`. Flaix écrasait donc le
   * comptoir sans condition — et si elle annonçait « prête » avant que
   * l'équipier n'ait appuyé, le client lisait « prête » et se présentait devant
   * un comptoir qui ne l'attendait pas. Deux écrans, deux vérités, et c'est le
   * client qui en paie le prix.
   *
   * Tant que la question « qui dit prête » n'est pas tranchée (décision produit,
   * voir `brain/FRONTIERE_FLAIX_OPS.md`), on retient la réponse la moins
   * coûteuse : **ne jamais annoncer au client un état plus avancé que celui du
   * service**. Dans l'autre sens, Flaix est libre — c'est elle qui sait qu'une
   * commande prend du retard.
   *
   * ⚠️ Si la décision tombe à « Flaix fait foi », il n'y a qu'une chose à
   * faire : supprimer cet appel dans `buildContentState`. Et ce jour-là, Flaix
   * devra écrire le VRAI statut de la commande (`OrderActorType.FLAIX` et la
   * transition `PREPARING → READY` existent déjà pour ça), pas seulement
   * l'affichage — sinon le comptoir, lui, resterait dans le noir.
   */
  private statutAffiche(
    duService: WidgetStatus,
    deFlaix: WidgetStatus | undefined,
  ): WidgetStatus {
    if (!deFlaix) return duService;

    // Ces deux-là ne sont pas une « avance » : ils décrivent autre chose, et
    // Flaix est la mieux placée pour les dire.
    if (deFlaix === 'DELAYED' || deFlaix === 'CANCELLED') return deFlaix;

    const avancement: Record<WidgetStatus, number> = {
      CREATED: 0,
      PREPARING: 1,
      DELAYED: 1,
      READY: 2,
      COLLECTED: 3,
      CANCELLED: 4,
    };

    // À égalité ou en retrait, Flaix passe (elle affine le libellé). En avance
    // sur le comptoir, on garde le comptoir.
    return avancement[deFlaix] > avancement[duService] ? duService : deFlaix;
  }

  /** Assemble l'état affichable d'une commande (créneau + buvette + estimation). */
  async buildContentState(
    orderId: string,
    overrideStatus?: WidgetStatus,
  ): Promise<LiveActivityContentState | null> {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      select: {
        publicOrderNumber: true,
        dailyNumber: true,
        status: true,
        estimatedReadyAt: true,
        pickupPointId: true,
        customerArrivedAt: true,
        slot: { select: { kind: true, startAt: true, endAt: true } },
        items: {
          where: { missingQuantity: { gt: 0 } },
          select: { productNameSnapshot: true, missingQuantity: true },
        },
      },
    });
    if (!order) return null;

    // `Order` porte l'identifiant du point de retrait mais pas de relation
    // Prisma vers `PickupPoint` : on résout le nom par une lecture dédiée
    // plutôt que d'ajouter une relation au schéma pour un seul libellé.
    const pickupPoint = await this.prisma.pickupPoint.findUnique({
      where: { id: order.pickupPointId },
      select: { name: true },
    });

    const status = this.statutAffiche(this.mapWidgetStatus(order.status), overrideStatus);
    // `?? []` : les doublures de test ne portent pas toujours les lignes.
    const missingItems = (order.items ?? []).map(
      (l) => `${l.missingQuantity}× ${l.productNameSnapshot}`,
    );
    // Le manque prend la place de l'étape tant que la commande est en cours :
    // c'est ce que le client doit lire en premier. Une fois récupérée ou
    // annulée, l'étape finale reprend ses droits.
    const enCours = status !== 'COLLECTED' && status !== 'CANCELLED';
    const creneau = creneauAffichable(order.slot) ? order.slot : null;
    return {
      status,
      statusLabel: missingItems.length > 0 && enCours ? LIBELLE_MANQUANT : WIDGET_LABELS[status],
      // Le numéro court que le client voit dans l'app (le widget ajoute « N° ») ;
      // le numéro long seulement pour une commande antérieure à la numérotation.
      orderNumber: order.dailyNumber != null ? String(order.dailyNumber) : order.publicOrderNumber,
      pickupPoint: pickupPoint?.name ?? null,
      estimatedReadyAt: order.estimatedReadyAt?.toISOString() ?? null,
      slotStartAt: creneau?.startAt.toISOString() ?? null,
      slotEndAt: creneau?.endAt.toISOString() ?? null,
      updatedAt: new Date().toISOString(),
      customerArrived: Boolean(order.customerArrivedAt),
      missingItems,
    };
  }

  // ─── Diffusion ──────────────────────────────────────────────

  /**
   * Pousse l'état courant d'une commande vers TOUTES ses activités actives
   * (l'utilisateur peut avoir plusieurs appareils).
   *
   * Termine automatiquement l'activité quand la commande atteint un état final :
   * une commande récupérée ou annulée n'a plus rien à suivre.
   */
  async pushOrderUpdate(
    orderId: string,
    overrideStatus?: WidgetStatus,
    /** Allume l'écran : seulement pour une nouvelle qui demande un geste. */
    alerte?: { title: string; body: string },
  ): Promise<number> {
    const activities = await this.prisma.liveActivity.findMany({
      where: { orderId, status: LiveActivityStatus.ACTIVE },
    });
    if (activities.length === 0) return 0;

    const contentState = await this.buildContentState(orderId, overrideStatus);
    if (!contentState) return 0;

    const isFinal =
      contentState.status === 'COLLECTED' || contentState.status === 'CANCELLED';
    const now = Date.now();

    let sent = 0;
    for (const activity of activities) {
      const result = await this.apns.sendLiveActivityUpdate(
        activity.pushToken,
        isFinal ? 'end' : 'update',
        contentState as unknown as Record<string, unknown>,
        {
          dismissalDate: isFinal ? new Date(now + DISMISS_AFTER_MS) : undefined,
          // À la fin du décompte quand il y en a un, sinon dans une heure —
          // voir `peremption.ts`.
          staleDate: isFinal ? undefined : dateDePeremption(contentState, now),
          alert: isFinal ? undefined : alerte,
        },
      );

      if (result.ok) {
        sent++;
        if (isFinal) {
          await this.prisma.liveActivity.update({
            where: { id: activity.id },
            data: { status: LiveActivityStatus.ENDED, endedAt: new Date() },
          });
        }
      } else if (result.tokenInvalid) {
        // Token mort : on cesse d'émettre plutôt que de réessayer en boucle.
        await this.prisma.liveActivity.update({
          where: { id: activity.id },
          data: { status: LiveActivityStatus.STALE, endedAt: new Date() },
        });
        // `BadDeviceToken` ne veut presque jamais dire « token corrompu » : il
        // veut dire « ce token n'appartient pas à cet environnement ». Une build
        // TestFlight est signée en PRODUCTION ; si `APNS_ENV` reste sur sa
        // valeur par défaut (sandbox), Apple refuse chaque mise à jour et
        // l'activité reste figée sur son état de départ. Le message doit
        // désigner ce réglage, sinon on cherche du côté du téléphone.
        const piste =
          result.reason === 'BadDeviceToken'
            ? ` — vérifiez APNS_ENV (${this.apns.environmentLabel()}) : il doit correspondre à la signature de la build (TestFlight/App Store = production)`
            : '';
        this.logger.warn(
          `Token de Live Activity invalide (${result.reason}) — activité ${activity.id} marquée STALE${piste}`,
        );
      } else {
        // `BadEnvironmentKeyInToken` designe la CLE, pas le token de l'appareil
        // ni le reglage d'environnement : Apple dit « cette cle d'API n'est pas
        // valable pour cet hote ». Une cle `.p8` creee en « Sandbox » seulement
        // est refusee sur l'hote de production -- et le message brut envoie
        // chercher du cote de APNS_ENV, qui peut etre parfaitement correct.
        //
        // Le remede n'est pas une variable : c'est une cle a recreer dans le
        // portail Apple, avec APNs actif pour Sandbox ET Production.
        const piste =
          result.reason === 'BadEnvironmentKeyInToken'
            ? ` — la CLÉ APNs (KEY_ID ${this.apns.keyIdLabel()}) n'est pas valable pour l'hôte ` +
              `${this.apns.environmentLabel()}. Ce n'est PAS APNS_ENV : recréez une clé APNs dans ` +
              'le portail Apple en cochant Sandbox ET Production, puis remplacez APNS_KEY_ID et ' +
              'APNS_PRIVATE_KEY.'
            : '';
        this.logger.warn(
          `Échec d'envoi APNs (${result.status} ${result.reason ?? ''}) pour l'activité ${activity.id}${piste}`,
        );
      }
    }
    return sent;
  }

  /**
   * SOURCE 1 — transition de commande Break Eat (board opérateur).
   *
   * Appelée en fire-and-forget après une transition : un incident sur la Live
   * Activity ne doit jamais empêcher une commande d'avancer.
   */
  async onOrderStatusChanged(orderId: string, status: OrderStatus): Promise<void> {
    try {
      if (status === OrderStatus.READY) await this.annoncerCommandePrete(orderId);
      else await this.pushOrderUpdate(orderId);
      if (TERMINAL_ORDER_STATUSES.includes(status)) {
        // Filet : si aucune activité n'a pu être notifiée (appareil hors ligne),
        // on les clôt tout de même côté serveur pour ne plus rien leur envoyer.
        await this.closeRemaining(orderId);
      }
    } catch (err) {
      this.logger.warn(
        `Mise à jour de Live Activity échouée (non bloquant) pour ${orderId}: ${
          err instanceof Error ? err.message : err
        }`,
      );
    }
  }

  /** Clôt les activités encore actives d'une commande terminée. */
  private async closeRemaining(orderId: string): Promise<void> {
    await this.prisma.liveActivity.updateMany({
      where: { orderId, status: LiveActivityStatus.ACTIVE },
      data: { status: LiveActivityStatus.ENDED, endedAt: new Date() },
    });
  }

  /**
   * Met à jour les informations opérationnelles calculées par Flaix
   * (estimation, créneau, point de retrait) puis pousse la mise à jour.
   *
   * On n'écrit QUE les champs fournis : un événement Flaix partiel ne doit pas
   * effacer une information encore valable.
   */
  async applyOperationalUpdate(
    orderId: string,
    data: { estimatedReadyAt?: Date | null; slotId?: string | null; pickupPointId?: string },
    overrideStatus?: WidgetStatus,
  ): Promise<void> {
    const patch: Prisma.OrderUpdateInput = {};
    if (data.estimatedReadyAt !== undefined) patch.estimatedReadyAt = data.estimatedReadyAt;
    if (data.slotId !== undefined) {
      patch.slot = data.slotId ? { connect: { id: data.slotId } } : { disconnect: true };
    }
    if (data.pickupPointId !== undefined) {
      patch.pickupPointId = data.pickupPointId;
    }
    if (Object.keys(patch).length > 0) {
      await this.prisma.order.update({ where: { id: orderId }, data: patch });
    }
    if (overrideStatus === 'READY') await this.annoncerCommandePrete(orderId, overrideStatus);
    else await this.pushOrderUpdate(orderId, overrideStatus);
  }

  /**
   * « TA COMMANDE EST PRÊTE » — LA SEULE ÉTAPE QUI SONNE (demande de Rémi, 11/11).
   *
   * Jusqu'ici, rien ne prévenait le client : le push par étape a été retiré le
   * 07/09 (il doublait la Live Activity), et la Live Activity se met à jour EN
   * SILENCE. « Prête » ne réveillait donc personne, et sur Android rien du tout.
   *
   * Désormais, et pour cette étape seulement :
   *  1. la Live Activity est mise à jour AVEC une alerte — l'écran s'allume,
   *     le téléphone sonne, l'activité se déploie ;
   *  2. si aucune activité n'a été atteinte (Android, Live Activity refusée ou
   *     terminée), une notification classique part, une seule fois.
   * Les autres étapes restent silencieuses : un client qu'on sonne à chaque
   * étape coupe les notifications.
   *
   * L'état est RELU avant d'annoncer : quand Flaix dit « prête » alors que le
   * comptoir prépare encore, l'écran garde « en préparation » (voir
   * `statutAffiche`) — et on ne sonne pas pour une nouvelle qu'on n'affiche
   * pas. Le comptoir sonnera quand il le dira.
   *
   * DURABLE ET SANS DOUBLON (audit Codex du 11/11). L'annonce est RÉSERVÉE
   * avant d'être émise : `readyAnnouncedAt` encore nul, et
   * `readyAnnounceDueAt` échu (ou nul, pour un « prête » venu de Flaix). La
   * réservation repousse l'échéance de `BAIL_ANNONCE_MS` : c'est le bail. Une
   * fois émise, `readyAnnouncedAt` est posé. Conséquences :
   *  - un serveur qui meurt en route laisse le bail expirer, et
   *    `rattraperAnnoncesPretes` reprend (au plus `ESSAIS_ANNONCE_MAX` fois) ;
   *  - une commande déjà annoncée par le comptoir ne sonne pas une seconde
   *    fois quand Flaix confirme « prête » ;
   *  - deux répliques ne sonnent pas ensemble : une seule obtient le bail.
   *
   * `rafraichirSiDejaPris` : hors rattrapage, une commande déjà annoncée (ou en
   * cours d'annonce ailleurs) reçoit tout de même la mise à jour SILENCIEUSE
   * de sa Live Activity — l'estimation ou le point de retrait ont pu changer.
   */
  async annoncerCommandePrete(
    orderId: string,
    overrideStatus?: WidgetStatus,
    rafraichirSiDejaPris = true,
  ): Promise<void> {
    const etat = await this.buildContentState(orderId, overrideStatus);
    if (!etat || etat.status !== 'READY') {
      if (rafraichirSiDejaPris) await this.pushOrderUpdate(orderId, overrideStatus);
      return;
    }

    const maintenant = new Date();
    const pris = await this.prisma.order.updateMany({
      where: {
        id: orderId,
        readyAnnouncedAt: null,
        readyAnnounceAttempts: { lt: ESSAIS_ANNONCE_MAX },
        OR: [{ readyAnnounceDueAt: null }, { readyAnnounceDueAt: { lte: maintenant } }],
      },
      data: {
        readyAnnounceDueAt: new Date(maintenant.getTime() + BAIL_ANNONCE_MS),
        readyAnnounceAttempts: { increment: 1 },
      },
    });
    if (pris.count === 0) {
      if (rafraichirSiDejaPris) await this.pushOrderUpdate(orderId, overrideStatus);
      return;
    }

    const titre = 'Ta commande est prête';
    const corps =
      `Commande n° ${etat.orderNumber} — ` +
      (etat.pickupPoint
        ? `à récupérer au point de retrait ${etat.pickupPoint}.`
        : 'à récupérer au point de retrait.');

    // Une exception ici laisse le bail courir : le rattrapage reprendra.
    const atteintes = await this.pushOrderUpdate(orderId, overrideStatus, { title: titre, body: corps });
    if (atteintes === 0 && this.expoPush && this.pushTokens) {
      const commande = await this.prisma.order.findUnique({
        where: { id: orderId },
        select: { userId: true },
      });
      const jetons = commande ? await this.pushTokens.tokensForUsers([commande.userId]) : [];
      if (jetons.length > 0) {
        // `?.` : une doublure de test sans cette méthode garde l'ancien envoi.
        const canaux = (await this.pushTokens.canauxCommandes?.(jetons)) ?? new Set<string>();
        const resultat = await this.expoPush.send(
          jetons.map((to) => ({
            to,
            ...(canaux.has(to) ? { channelId: CANAL_COMMANDES } : {}),
            title: titre,
            body: corps,
            sound: 'default' as const,
            // L'app ouvre « Mes commandes » (App.expo.tsx, `ecouterOuvertures`).
            data: { type: 'order_ready', orderId },
          })),
        );
        if (resultat.invalidTokens.length > 0) {
          await this.pushTokens.purgeInvalid(resultat.invalidTokens);
        }
        // `send` NE LÈVE JAMAIS (audit Codex du 26/11/2026, P1) : une panne
        // Expo revient en `sent: 0`. Des appareils existent mais aucun n'a été
        // atteint : PAS « fait ». Le bail court, le rattrapage reprendra (au
        // plus ESSAIS_ANNONCE_MAX fois) — comme pour une exception.
        if (resultat.sent === 0) {
          this.logger.warn(
            `Annonce « prête » de ${orderId} : aucun appareil atteint (${resultat.failed} échec(s)), reprise au rattrapage`,
          );
          return;
        }
      }
    }

    // FAIT. Un client sans appareil joignable est aussi « fait » : réessayer ne
    // lui fera pas pousser un téléphone.
    await this.prisma.order.update({
      where: { id: orderId },
      data: { readyAnnouncedAt: new Date(), readyAnnounceDueAt: null },
    });
  }

  /**
   * LE RATTRAPAGE DES ANNONCES « PRÊTE » — chaque minute.
   *
   * L'envoi immédiat couvre le cas normal ; ce tour n'existe que pour les
   * ratés : serveur arrêté entre le commit et l'envoi, APNs ou Expo en panne.
   * Une commande qui n'est plus prête (récupérée, annulée) est abandonnée :
   * annoncer « prête » à quelqu'un qui a déjà son plateau serait faux.
   */
  @Cron(CronExpression.EVERY_MINUTE)
  async rattraperAnnoncesPretes(): Promise<number> {
    if (this.rattrapageEnCours) return 0;
    this.rattrapageEnCours = true;
    let reprises = 0;
    try {
      const dues = await this.prisma.order.findMany({
        where: {
          readyAnnouncedAt: null,
          readyAnnounceDueAt: { lte: new Date() },
          readyAnnounceAttempts: { lt: ESSAIS_ANNONCE_MAX },
        },
        select: { id: true, status: true },
        orderBy: { readyAnnounceDueAt: 'asc' },
        take: 50,
      });
      for (const due of dues) {
        try {
          if (due.status !== OrderStatus.READY) {
            await this.prisma.order.updateMany({
              where: { id: due.id, readyAnnouncedAt: null },
              data: { readyAnnounceDueAt: null },
            });
            continue;
          }
          await this.annoncerCommandePrete(due.id, undefined, false);
          reprises++;
        } catch (err) {
          this.logger.warn(
            `Annonce « prête » encore en échec pour ${due.id} (reprise à la minute) : ${
              err instanceof Error ? err.message : err
            }`,
          );
        }
      }
    } catch (err) {
      this.logger.warn(
        `Rattrapage des annonces « prête » impossible ce tour-ci : ${
          err instanceof Error ? err.message : err
        }`,
      );
    } finally {
      this.rattrapageEnCours = false;
    }
    return reprises;
  }
}
