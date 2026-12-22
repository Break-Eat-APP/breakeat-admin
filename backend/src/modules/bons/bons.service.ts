import { ConflictException, GoneException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import type { CommandeFlaix } from '../flaix/commandes-client-flaix.service';
import {
  type ArticleBon,
  type VueBon,
  FORME_CODE,
  estTermine,
  etatBonDepuisCommande,
  etatBonDepuisFlaix,
  expireLe,
  genererCode,
  lireArticles,
} from './bon-partage';

/** Ce que l'app reçoit : le lien à envoyer. */
export interface LienBon {
  lien: string;
}

/** Une commande BreakEat terminée (remise ou annulée) : plus rien à aller chercher. */
const STATUTS_FINIS = new Set(['PICKED_UP', 'COMPLETED', 'CANCELLED']);
/** Les transitions qui disent « remise au client ». */
const ETATS_REMISE = ['PICKED_UP', 'COMPLETED'];

const NON_TROUVE = "Ce lien n'existe pas.";
const EXPIRE = "Ce lien n'est plus valable.";

/**
 * LE BON ENVOYÉ À UN PROCHE (22/12/2026, 1.7.180). Voir `bon-partage.ts`.
 *
 * Deux portes :
 *  - l'app (client CONNECTÉ) demande le lien d'une de SES commandes en cours ;
 *  - la page publique lit le bon par son code, sans compte.
 *
 * La page ne coûte AUCUN appel à Flaix : l'état d'une commande Flaix est celui
 * que la surveillance tient déjà en base (`suivis_commandes_flaix`, relu chez
 * Flaix toutes les 15 s jusqu'à « prête », puis toutes les 60 s).
 */
@Injectable()
export class BonsService {
  private readonly logger = new Logger('BonsPartages');

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  /** Le lien d'une commande BreakEat du client. */
  async pourCommande(userId: string, orderId: string): Promise<LienBon> {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, userId },
      select: {
        id: true,
        status: true,
        dailyNumber: true,
        publicOrderNumber: true,
        venueId: true,
        supplierId: true,
        createdAt: true,
        items: { select: { productNameSnapshot: true, quantity: true } },
      },
    });
    // Même réponse qu'elle n'existe pas ou qu'elle soit à un autre client.
    if (!order) throw new NotFoundException('Commande introuvable.');
    const existant = await this.prisma.bonPartage.findUnique({ where: { orderId }, select: { code: true } });
    if (existant) return this.lien(existant.code);
    if (STATUTS_FINIS.has(order.status)) throw new ConflictException('Cette commande est déjà terminée.');

    const [lieu, buvette] = await Promise.all([
      this.prisma.venue.findUnique({ where: { id: order.venueId }, select: { name: true } }),
      this.prisma.supplier.findUnique({ where: { id: order.supplierId }, select: { name: true } }),
    ]);
    const numero = order.dailyNumber != null ? String(order.dailyNumber) : order.publicOrderNumber;
    return this.creer(
      {
        userId,
        orderId: order.id,
        numero,
        lieu: lieu?.name ?? null,
        pointDeRetrait: buvette?.name ?? null,
        articles: regrouper(order.items.map((i) => ({ nom: i.productNameSnapshot, quantite: i.quantity }))),
        passeeLe: order.createdAt,
      },
      { orderId: order.id },
    );
  }

  /**
   * Le lien d'une commande Flaix du client. `commande` vient de SA liste, lue
   * chez Flaix par son e-mail en base (le contrôleur Flaix) : un client ne peut
   * partager que les siennes. Le suivi en base doit exister — c'est lui qui
   * donne l'état à la page.
   */
  /**
   * Le lien déjà donné à CE client pour cette commande Flaix, sans rien demander
   * à Flaix (audit du 22/12) : renvoyer le bon ne coûte pas une lecture de sa
   * liste. Null s'il n'existe pas, ou s'il est à un autre client.
   */
  async lienFlaixExistant(userId: string, jeton: string): Promise<LienBon | null> {
    const existant = await this.prisma.bonPartage.findUnique({
      where: { jetonFlaix: jeton },
      select: { code: true, userId: true },
    });
    return existant && existant.userId === userId ? this.lien(existant.code) : null;
  }

  async pourCommandeFlaix(userId: string, commande: CommandeFlaix): Promise<LienBon> {
    const existant = await this.prisma.bonPartage.findUnique({
      where: { jetonFlaix: commande.id },
      select: { code: true, userId: true },
    });
    if (existant && existant.userId === userId) return this.lien(existant.code);
    if (existant) throw new NotFoundException('Commande introuvable pour le moment.');

    const suivi = await this.prisma.suiviCommandeFlaix.findFirst({
      where: { jeton: commande.id, userId },
      select: { etat: true, passeeLe: true },
    });
    if (!suivi) throw new NotFoundException('Commande introuvable pour le moment.');
    if (!commande.enCours || estTermine(etatBonDepuisFlaix(suivi.etat))) {
      throw new ConflictException('Cette commande est déjà terminée.');
    }
    return this.creer(
      {
        userId,
        jetonFlaix: commande.id,
        numero: commande.numero,
        lieu: commande.lieu,
        pointDeRetrait: commande.pointDeRetrait ?? commande.evenement,
        articles: regrouper(commande.lignes.map((l) => ({ nom: l.produit, quantite: l.quantite }))),
        passeeLe: suivi.passeeLe,
      },
      { jetonFlaix: commande.id },
    );
  }

  /** La page publique : le bon, tel qu'il est maintenant. */
  async lire(code: string, maintenant: Date = new Date()): Promise<VueBon> {
    if (!FORME_CODE.test(code)) throw new NotFoundException(NON_TROUVE);
    const bon = await this.prisma.bonPartage.findUnique({
      where: { code },
      include: {
        suivi: { select: { etat: true, remiseLe: true, retraitAffiche: true, retraitPrevu: true, updatedAt: true } },
        order: { select: { id: true, status: true, estimatedReadyAt: true, slot: { select: { startAt: true } } } },
      },
    });
    if (!bon) throw new NotFoundException(NON_TROUVE);

    let etat: VueBon['etat'];
    let remiseLe: Date | null = null;
    let retrait: Date | null = null;
    if (bon.order) {
      etat = etatBonDepuisCommande(bon.order.status);
      retrait = bon.order.estimatedReadyAt ?? bon.order.slot?.startAt ?? null;
      if (etat === 'remise') {
        const remise = await this.prisma.orderAuditTrail.findFirst({
          where: { orderId: bon.order.id, nextState: { in: ETATS_REMISE } },
          orderBy: { createdAt: 'asc' },
          select: { createdAt: true },
        });
        remiseLe = remise?.createdAt ?? null;
      }
    } else if (bon.suivi) {
      etat = etatBonDepuisFlaix(bon.suivi.etat);
      retrait = bon.suivi.retraitAffiche ?? bon.suivi.retraitPrevu;
      // Remise vue dans la liste, ou par le suivi : à défaut, la dernière mise à jour.
      if (etat === 'remise') remiseLe = bon.suivi.remiseLe ?? bon.suivi.updatedAt;
    } else {
      throw new NotFoundException(NON_TROUVE);
    }

    const fin = expireLe(bon.passeeLe, remiseLe);
    if (maintenant.getTime() > fin.getTime()) throw new GoneException(EXPIRE);
    return {
      numero: bon.numero,
      etat,
      lieu: bon.lieu,
      pointDeRetrait: bon.pointDeRetrait,
      articles: lireArticles(bon.articles),
      retraitAnnonce: etat === 'envoyee' || etat === 'preparation' ? (retrait?.toISOString() ?? null) : null,
      remiseLe: remiseLe?.toISOString() ?? null,
      expireLe: fin.toISOString(),
    };
  }

  /**
   * Crée le bon, avec un code neuf. Deux demandes en même temps pour la même
   * commande : la seconde retrouve le bon de la première (clé unique en base).
   */
  private async creer(
    data: Omit<Prisma.BonPartageUncheckedCreateInput, 'code' | 'articles'> & { articles: ArticleBon[] },
    cle: { orderId: string } | { jetonFlaix: string },
  ): Promise<LienBon> {
    for (let essai = 0; essai < 3; essai++) {
      try {
        const bon = await this.prisma.bonPartage.create({
          data: { ...data, code: genererCode(), articles: data.articles as unknown as Prisma.InputJsonValue },
          select: { code: true },
        });
        // Le numéro seulement — jamais le code, qui ouvre la page.
        this.logger.log(`Bon envoyé à un proche : commande n° ${data.numero}`);
        return this.lien(bon.code);
      } catch (e: unknown) {
        if (!(e instanceof Prisma.PrismaClientKnownRequestError) || e.code !== 'P2002') throw e;
        const deja = await this.prisma.bonPartage.findUnique({ where: cle as Prisma.BonPartageWhereUniqueInput });
        if (deja) {
          if (deja.userId !== data.userId) throw new NotFoundException('Commande introuvable pour le moment.');
          return this.lien(deja.code);
        }
        // Sinon : le code tiré existait déjà (une chance sur 10^21). On retire.
      }
    }
    throw new ConflictException("Le lien n'a pas pu être créé. Réessaie.");
  }

  private lien(code: string): LienBon {
    const site = (this.config.get<string>('app.split.webUrl') ?? '').replace(/\/+$/, '');
    return { lien: `${site}/bon/${code}` };
  }
}

/** « 2 × Frites » plutôt que deux lignes « Frites » : les articles, regroupés par nom. */
export function regrouper(articles: ArticleBon[]): ArticleBon[] {
  const parNom = new Map<string, number>();
  for (const a of articles) {
    const nom = a.nom.trim();
    if (!nom || !(a.quantite > 0)) continue;
    parNom.set(nom, (parNom.get(nom) ?? 0) + Math.round(a.quantite));
  }
  return [...parNom].map(([nom, quantite]) => ({ nom, quantite }));
}
