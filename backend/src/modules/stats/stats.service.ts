import { createHash } from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import { OrderStatus } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { nomsDesLieuxFlaix } from '../flaix/lieu-commande-flaix';
import { bilanVentesFlaix, debutVentesFlaix, ventesFlaixDuClub, type BilanVentesFlaix } from '../flaix/ventes-flaix';
import { perimetreCa } from '../../common/helpers/perimetre-ca';
import { idsLieuxDEssai } from '../../common/helpers/lieux-d-essai';
import {
  requireOrgAccess,
  MANAGE_ROLES,
} from '../../common/helpers/require-org-access';
import {
  tauxMoyenBps,
  ventilerSurTotal,
  type LigneTva,
  type TrancheTva,
  type VentilationTva,
} from '../../common/helpers/tva';
import { ventilationCommandes } from '../../common/helpers/ventilation-commandes';

/**
 * Le chiffre d'affaires d'un périmètre (organisation ou événement), en centimes
 * entiers. `Order.totalCents` est TTC ; le HT se déduit du TAUX DE CHAQUE
 * LIGNE, pas d'un taux unique : une buvette qui vend une bière (20 %) et un
 * sandwich (10 %) n'a pas un taux, elle en a deux, et sa déclaration se remplit
 * taux par taux. Voir `common/helpers/tva.ts`.
 */
export interface RevenueBlock {
  caTtcCents: number;
  caHtCents: number;
  /**
   * Taux MOYEN effectivement collecté (0.13 = 13 %), pour une étiquette de
   * vignette quand la place manque. Jamais une base de déclaration : c'est
   * `vatBreakdown` qui fait foi.
   */
  vatRate: number;
  /** Le détail par taux, du plus bas au plus élevé. Vide si aucune vente. */
  vatBreakdown: TrancheTva[];
}

export interface BasketBlock {
  htCents: number;
  ttcCents: number;
}

/** One event row inside an org overview, with its own revenue rollup. */
export interface OrgEventStat {
  id: string;
  name: string;
  status: string;
  startAt: string;
  endAt: string;
  caTtcCents: number;
  caHtCents: number;
  ordersCount: number;
  /** Les commandes Flaix remises de ce match (14/12/2026), À PART des chiffres BreakEat. */
  flaix: { commandes: number; caTtcCents: number; caHtCents: number };
}

export interface OrgStatsOverview {
  organizationId: string;
  revenue: RevenueBlock;
  ordersCount: number;
  averageBasket: BasketBlock;
  eventsCount: number;
  /** Events currently in progress (startAt <= now <= endAt). */
  activeEventsCount: number;
  events: OrgEventStat[];
  /**
   * Les ventes Flaix du club (14/12/2026, Rémi : « tout est à 0 » là où Flaix
   * encaisse). À PART : `revenue` et `ordersCount` restent ce que BreakEat a
   * encaissé — la comptabilité les lit ; le tableau de bord additionne.
   */
  flaix: BilanVentesFlaix;
}

/** Granularité d'une lecture par période. */
export type PeriodGranularity = 'day' | 'week' | 'month';

/** Une tranche de temps avec son chiffre d'affaires. */
export interface PeriodBucket {
  /** Début de la tranche, en ISO. Le libellé se compose côté interface. */
  startAt: string;
  caTtcCents: number;
  caHtCents: number;
  ordersCount: number;
}

export interface PeriodStats {
  organizationId: string;
  granularity: PeriodGranularity;
  from: string;
  to: string;
  revenue: RevenueBlock;
  ordersCount: number;
  averageBasket: BasketBlock;
  /** Tranches triées du plus ancien au plus récent, y compris les vides. */
  buckets: PeriodBucket[];
  /** Meilleures ventes sur la période (max 10). */
  topProducts: TopProduct[];
}

export interface TopProduct {
  productId: string;
  name: string;
  quantity: number;
  revenueCents: number;
}

export interface EventStats {
  event: {
    id: string;
    name: string;
    status: string;
    startAt: string;
    endAt: string;
    organizationId: string;
  };
  revenue: RevenueBlock;
  ordersCount: number;
  averageBasket: BasketBlock;
  /** Count of revenue-qualifying orders per lifecycle status (sums to ordersCount). */
  ordersByStatus: Record<OrderStatus, number>;
  /** Best sellers by quantity (max 10). */
  topProducts: TopProduct[];
  /** Les commandes Flaix remises de ce match (14/12/2026), à part. */
  flaix: BilanVentesFlaix;
}

/**
 * StatsService — org/event analytics for the manager dashboard.
 *
 * Access: gated to MANAGE_ROLES (ORG_ADMIN, MANAGER) via requireOrgAccess —
 * revenue is sensitive, so OPERATOR / MARKETING members are excluded.
 * SUPER_ADMIN bypasses (handled inside requireOrgAccess).
 *
 * Revenue rule (mirrors BackofficeService): an order counts toward CA only when
 * paymentStatus = SUCCEEDED ET status ≠ CANCELLED (commandes annulées exclues,
 * cohérent avec le libellé de l'UI compta). Le CA HT se déduit du taux de TVA
 * figé sur chaque ligne de commande — voir `common/helpers/tva.ts`.
 *
 * Read-only: no schema, no writes — pure aggregation over existing tables.
 */
@Injectable()
export class StatsService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── Org overview ─────────────────────────────────────────────

  /**
   * Org-wide KPIs (CA HT/TTC, order count, average basket) plus a per-event
   * revenue breakdown. Restricted to managers of the org.
   */
  /**
   * LES NOTES LAISSEES PAR LES CLIENTS, pour un club.
   *
   * Meme garde que le reste du module (`requireOrgAccess`), donc un
   * SUPER_ADMIN la franchit et le back-office lit le meme endpoint que la
   * console du club : deux routes donneraient deux moyennes pour la meme
   * buvette, et c'est la pire des divergences — personne ne saurait laquelle
   * croire.
   *
   * On rend la REPARTITION et pas seulement la moyenne. Une moyenne de 3
   * recouvre deux realites opposees : « tout le monde trouve ca moyen » et
   * « la moitie adore, la moitie deteste ». La seconde se corrige, la
   * premiere se repense.
   */
  async getOrgRatings(orgId: string, userId: string, limite = 100) {
    await requireOrgAccess(this.prisma, userId, orgId, MANAGE_ROLES);
    const max = Math.min(Math.max(limite, 1), 500);

    const [notes, repartition, notesFlaix] = await Promise.all([
      this.prisma.orderRating.findMany({
        where: { organizationId: orgId },
        orderBy: { createdAt: 'desc' },
        take: max,
        select: {
          id: true,
          stars: true,
          comment: true,
          createdAt: true,
          supplierId: true,
          venueId: true,
          order: { select: { publicOrderNumber: true, dailyNumber: true, venueId: true } },
        },
      }),
      this.prisma.orderRating.groupBy({
        by: ['stars'],
        where: { organizationId: orgId },
        _count: { _all: true },
      }),
      this.notesFlaixDuClub(orgId),
    ]);

    // Le nom de la buvette se lit a part : `OrderRating` ne porte qu'un
    // identifiant, et une buvette renommee ne doit pas reecrire l'historique.
    const buvettes = await this.prisma.supplier.findMany({
      where: { id: { in: [...new Set(notes.map((n) => n.supplierId))] } },
      select: { id: true, name: true },
    });
    const nomDe = new Map(buvettes.map((b) => [b.id, b.name]));
    // LE LIEU de chaque avis, en plus de la buvette (Rémi, 04/12/2026).
    const [lieuBreakEat, lieuFlaix] = await Promise.all([
      this.nomsDesLieux(notes),
      nomsDesLieuxFlaix(this.prisma, notesFlaix),
    ]);

    // Les notes BreakEat ET Flaix comptent ensemble (27/11/2026).
    const parEtoiles = new Map<number, number>(repartition.map((r) => [r.stars, r._count._all]));
    for (const n of notesFlaix) parEtoiles.set(n.stars, (parEtoiles.get(n.stars) ?? 0) + 1);
    const total = [...parEtoiles.values()].reduce((t, x) => t + x, 0);
    const somme = [...parEtoiles.entries()].reduce((t, [stars, x]) => t + stars * x, 0);

    return {
      total,
      /** Moyenne sur 5, a une decimale. `null` tant qu'aucune note n'existe —
       *  un « 0,0 » se lirait comme une tres mauvaise note. */
      moyenne: total > 0 ? Math.round((somme / total) * 10) / 10 : null,
      /** Combien de 1, de 2, … de 5. Toujours les cinq lignes, meme a zero :
       *  une barre absente ne se distingue pas d'une barre vide. */
      repartition: [1, 2, 3, 4, 5].map((stars) => ({ stars, nombre: parEtoiles.get(stars) ?? 0 })),
      notes: [
        ...notes.map((n) => ({
          id: n.id,
          stars: n.stars,
          comment: n.comment,
          createdAt: n.createdAt.toISOString(),
          lieu: lieuBreakEat(n),
          buvette: nomDe.get(n.supplierId) ?? null,
          commande: n.order?.dailyNumber ?? n.order?.publicOrderNumber ?? null,
        })),
        ...notesFlaix.map((n) => ({
          // Le jeton Flaix est un droit d'accès : jamais renvoyé. Une
          // empreinte suffit à distinguer les lignes.
          id: `flaix-${createHash('sha256').update(n.jeton).digest('hex').slice(0, 16)}`,
          stars: n.stars,
          comment: n.comment,
          createdAt: n.createdAt.toISOString(),
          lieu: lieuFlaix(n),
          buvette: n.pointDeRetrait,
          commande: n.numero || null,
        })),
      ]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, max),
    };
  }

  /**
   * TOUS LES AVIS DE LA PLATEFORME, pour le back-office (27/11/2026).
   *
   * Rémi : « que tous les avis s'affichent et que je puisse les filtrer, pour
   * ne pas regarder club par club s'il y en a de nouveaux ». Les plus récents
   * d'abord, BreakEat et Flaix mêlés, chacun avec son club. Le filtrage (club,
   * étoiles, commentaire) se fait dans la page : 500 lignes suffisent à la
   * plateforme aujourd'hui.
   *
   * Réservé au SUPER_ADMIN (garde dans le contrôleur) : c'est une lecture
   * entre clubs, sans cloisonnement, par conception.
   */
  async getToutesLesNotes(limite = 500) {
    const max = Math.min(Math.max(limite, 1), 1000);
    const [breakeat, flaix] = await Promise.all([
      this.prisma.orderRating.findMany({
        orderBy: { createdAt: 'desc' },
        take: max,
        select: {
          id: true,
          stars: true,
          comment: true,
          createdAt: true,
          organizationId: true,
          supplierId: true,
          venueId: true,
          order: { select: { publicOrderNumber: true, dailyNumber: true, venueId: true } },
        },
      }),
      this.prisma.noteCommandeFlaix.findMany({
        orderBy: { createdAt: 'desc' },
        take: max,
        select: {
          jeton: true,
          stars: true,
          comment: true,
          createdAt: true,
          numero: true,
          pointDeRetrait: true,
          lieuFlaix: true,
          evenementFlaix: true,
        },
      }),
    ]);

    // Le club d'une note Flaix : par le match importé, sinon par le lieu —
    // seulement si UN seul club porte ce lieu (même règle que `notesFlaixDuClub`).
    const idsMatchs = [...new Set(flaix.map((n) => n.evenementFlaix).filter((x): x is string => !!x))];
    const idsLieux = [...new Set(flaix.map((n) => n.lieuFlaix).filter((x): x is string => !!x))];
    const [matchs, lieux, buvettes] = await Promise.all([
      idsMatchs.length
        ? this.prisma.event.findMany({
            where: { flaixEventId: { in: idsMatchs } },
            select: { flaixEventId: true, organizationId: true },
          })
        : Promise.resolve([]),
      idsLieux.length
        ? this.prisma.venue.findMany({
            where: { flaixVenueId: { in: idsLieux } },
            select: { flaixVenueId: true, organizationId: true },
          })
        : Promise.resolve([]),
      this.prisma.supplier.findMany({
        where: { id: { in: [...new Set(breakeat.map((n) => n.supplierId))] } },
        select: { id: true, name: true },
      }),
    ]);
    const clubDuMatch = new Map(matchs.map((m) => [m.flaixEventId, m.organizationId]));
    const clubsDuLieu = new Map<string, Set<string>>();
    for (const l of lieux) {
      const k = l.flaixVenueId as string;
      clubsDuLieu.set(k, (clubsDuLieu.get(k) ?? new Set()).add(l.organizationId));
    }
    const clubFlaix = (n: { evenementFlaix: string | null; lieuFlaix: string | null }): string | null => {
      if (n.evenementFlaix && clubDuMatch.has(n.evenementFlaix)) return clubDuMatch.get(n.evenementFlaix) ?? null;
      const parLieu = n.lieuFlaix ? clubsDuLieu.get(n.lieuFlaix) : undefined;
      return parLieu && parLieu.size === 1 ? [...parLieu][0] : null;
    };

    const lignesFlaix = flaix.map((n) => ({ n, clubId: clubFlaix(n) }));
    const idsClubs = [
      ...new Set([...breakeat.map((n) => n.organizationId), ...lignesFlaix.map((l) => l.clubId)].filter((x): x is string => !!x)),
    ];
    const clubs = await this.prisma.organization.findMany({
      where: { id: { in: idsClubs } },
      select: { id: true, name: true },
    });
    const nomClub = new Map(clubs.map((c) => [c.id, c.name]));
    const nomBuvette = new Map(buvettes.map((b) => [b.id, b.name]));
    const club = (id: string | null) => (id ? { id, nom: nomClub.get(id) ?? 'Club supprimé' } : null);
    const [lieuBreakEat, lieuFlaix] = await Promise.all([
      this.nomsDesLieux(breakeat),
      nomsDesLieuxFlaix(this.prisma, flaix),
    ]);

    const notes = [
      ...breakeat.map((n) => ({
        id: n.id,
        source: 'breakeat' as const,
        stars: n.stars,
        comment: n.comment,
        createdAt: n.createdAt.toISOString(),
        club: club(n.organizationId),
        lieu: lieuBreakEat(n),
        buvette: nomBuvette.get(n.supplierId) ?? null,
        commande: n.order?.dailyNumber ?? n.order?.publicOrderNumber ?? null,
      })),
      ...lignesFlaix.map(({ n, clubId }) => ({
        // Le jeton Flaix est un droit d'accès : une empreinte, jamais le jeton.
        id: `flaix-${createHash('sha256').update(n.jeton).digest('hex').slice(0, 16)}`,
        source: 'flaix' as const,
        stars: n.stars,
        comment: n.comment,
        createdAt: n.createdAt.toISOString(),
        club: club(clubId),
        lieu: lieuFlaix(n),
        buvette: n.pointDeRetrait,
        commande: n.numero || null,
      })),
    ]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, max);

    return { notes };
  }

  /**
   * LES NOTES DES COMMANDES FLAIX D'UN CLUB (27/11/2026).
   *
   * Rémi notait ses commandes Flaix et ne voyait rien dans « Avis » : ces notes
   * vivent dans `notes_commandes_flaix` (1.7.64), que cette page ne lisait pas.
   *
   * Une note Flaix ne porte pas notre club : elle porte le match et le lieu
   * CHEZ FLAIX. On la rattache comme l'image du lieu sur le ticket
   * (`flaix.controller.ts`, `avecImagesDuLieu`) :
   *  1. par le match importé (`Event.flaixEventId`) — le plus sûr ;
   *  2. à défaut, par le lieu (`Venue.flaixVenueId`), SAUF si son match est
   *     connu chez un AUTRE club : une note ne passe jamais d'un club à l'autre.
   */
  /**
   * Le nom du LIEU d'avis BreakEat : celui de l'avis, sinon celui de la
   * commande. Lu à part, comme la buvette : un lieu renommé suit.
   */
  private async nomsDesLieux(
    notes: { venueId: string | null; order: { venueId: string } | null }[],
  ): Promise<(n: { venueId: string | null; order: { venueId: string } | null }) => string | null> {
    const id = (n: { venueId: string | null; order: { venueId: string } | null }) => n.venueId ?? n.order?.venueId ?? null;
    const ids = [...new Set(notes.map(id).filter((x): x is string => !!x))];
    const lieux = ids.length
      ? await this.prisma.venue.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } })
      : [];
    const nom = new Map(lieux.map((l) => [l.id, l.name]));
    return (n) => {
      const v = id(n);
      return v ? (nom.get(v) ?? null) : null;
    };
  }

  private async notesFlaixDuClub(orgId: string) {
    const [matchs, lieux] = await Promise.all([
      this.prisma.event.findMany({
        where: { organizationId: orgId, flaixEventId: { not: null } },
        select: { flaixEventId: true },
      }),
      this.prisma.venue.findMany({
        where: { organizationId: orgId, flaixVenueId: { not: null } },
        select: { flaixVenueId: true },
      }),
    ]);
    const idsMatchs = matchs.map((m) => m.flaixEventId as string);
    const idsLieux = lieux.map((l) => l.flaixVenueId as string);
    if (idsMatchs.length === 0 && idsLieux.length === 0) return [];

    const candidates = await this.prisma.noteCommandeFlaix.findMany({
      where: {
        OR: [
          ...(idsMatchs.length ? [{ evenementFlaix: { in: idsMatchs } }] : []),
          ...(idsLieux.length ? [{ lieuFlaix: { in: idsLieux } }] : []),
        ],
      },
      orderBy: { createdAt: 'desc' },
      take: 5000,
      select: {
        jeton: true,
        stars: true,
        comment: true,
        createdAt: true,
        numero: true,
        pointDeRetrait: true,
        evenementFlaix: true,
        lieuFlaix: true,
      },
    });

    // Un match importé chez un autre club l'emporte sur le lieu.
    const nosMatchs = new Set(idsMatchs);
    const autres = candidates
      .map((n) => n.evenementFlaix)
      .filter((e): e is string => !!e && !nosMatchs.has(e));
    const matchsAilleurs = autres.length
      ? new Set(
          (
            await this.prisma.event.findMany({
              where: { flaixEventId: { in: [...new Set(autres)] }, organizationId: { not: orgId } },
              select: { flaixEventId: true },
            })
          ).map((e) => e.flaixEventId),
        )
      : new Set<string | null>();
    return candidates.filter((n) => !(n.evenementFlaix && matchsAilleurs.has(n.evenementFlaix)));
  }

  async getOrgOverview(orgId: string, userId: string): Promise<OrgStatsOverview> {
    await requireOrgAccess(this.prisma, userId, orgId, MANAGE_ROLES);

    const debutFlaix = debutVentesFlaix();
    // Les lieux d'essai ne comptent jamais (Rémi, 14/12/2026).
    const essais = await idsLieuxDEssai(this.prisma);
    const [agg, events, perEvent, ventesFlaix] = await Promise.all([
      this.prisma.order.aggregate({
        where: perimetreCa({ organizationId: orgId }, essais),
        _sum: { totalCents: true },
        _count: { _all: true },
      }),
      this.prisma.event.findMany({
        // Contenant permanent exclu : une ligne « Service continu » agrégeant
        // tout le chiffre d'affaires depuis l'ouverture n'apprend rien. Pour un
        // lieu permanent, la lecture utile est par période — c'est le prochain
        // chantier (statistiques par jour / semaine).
        where: { organizationId: orgId, isPermanentContainer: false },
        orderBy: { startAt: 'desc' },
        select: { id: true, name: true, status: true, startAt: true, endAt: true },
      }),
      this.prisma.order.groupBy({
        by: ['eventId'],
        where: perimetreCa({ organizationId: orgId }, essais),
        _sum: { totalCents: true },
        _count: { _all: true },
      }),
      ventesFlaixDuClub(this.prisma, orgId, {}, debutFlaix),
    ]);

    // Les ventes Flaix de chaque match (celles rattachées par le seul lieu
    // n'ont pas de match : elles comptent dans le total du club seulement).
    const flaixParMatch = new Map<string, { commandes: number; caTtcCents: number; caHtCents: number }>();
    for (const v of ventesFlaix) {
      if (!v.eventId) continue;
      const f = flaixParMatch.get(v.eventId) ?? { commandes: 0, caTtcCents: 0, caHtCents: 0 };
      f.commandes += 1;
      f.caTtcCents += v.totalCents;
      f.caHtCents += v.totalHtCents ?? 0;
      flaixParMatch.set(v.eventId, f);
    }

    const revByEvent = new Map<string, { ttc: number; count: number }>();
    for (const row of perEvent) {
      revByEvent.set(row.eventId, {
        ttc: row._sum.totalCents ?? 0,
        count: row._count._all,
      });
    }

    const caTtcCents = agg._sum.totalCents ?? 0;
    const ordersCount = agg._count._all;

    // Les lignes de commande, groupees par evenement ET par taux, en une seule
    // requete : le HT de chaque evenement depend de ce qu'il a vendu. Un match
    // ou la biere domine n'a pas le meme HT qu'un match sans buvette alcool, et
    // une moyenne appliquee a tous effacerait justement cet ecart.
    const lignesParEvenement = await this.lignesParEvenement(orgId, essais);
    const ventilationOrg = ventilerSurTotal(
      [...lignesParEvenement.values()].flat(),
      caTtcCents,
    );

    const now = new Date();
    const eventStats: OrgEventStat[] = events.map((e) => {
      const r = revByEvent.get(e.id) ?? { ttc: 0, count: 0 };
      const v = ventilerSurTotal(lignesParEvenement.get(e.id) ?? [], r.ttc);
      return {
        id: e.id,
        name: e.name,
        status: e.status,
        startAt: e.startAt.toISOString(),
        endAt: e.endAt.toISOString(),
        caTtcCents: r.ttc,
        caHtCents: v.htCents,
        ordersCount: r.count,
        flaix: flaixParMatch.get(e.id) ?? { commandes: 0, caTtcCents: 0, caHtCents: 0 },
      };
    });

    const activeEventsCount = events.filter(
      (e) => e.startAt <= now && e.endAt >= now,
    ).length;

    return {
      organizationId: orgId,
      revenue: StatsService.bloc(ventilationOrg),
      ordersCount,
      averageBasket: this.averageBasket(caTtcCents, ventilationOrg.htCents, ordersCount),
      eventsCount: events.length,
      activeEventsCount,
      events: eventStats,
      flaix: bilanVentesFlaix(ventesFlaix, debutFlaix),
    };
  }

  // ─── Lecture par période ──────────────────────────────────────

  /**
   * PHASE 22 — chiffre d'affaires découpé dans le temps.
   *
   * C'est la lecture des lieux ouverts en continu : un restaurant ne se lit
   * pas « par match », il se lit par jour, par semaine ou par mois. La
   * répartition par événement, elle, reste pour les stades.
   *
   * L'agrégation se fait sur `Order.createdAt` : l'événement n'intervient à
   * aucun moment, ce qui rend cette lecture valable pour les deux rythmes.
   */
  async getPeriodStats(
    orgId: string,
    userId: string,
    options: { granularity?: PeriodGranularity; from?: string; to?: string } = {},
  ): Promise<PeriodStats> {
    await requireOrgAccess(this.prisma, userId, orgId, MANAGE_ROLES);

    const granularity = options.granularity ?? 'day';
    const { from, to } = this.resolveRange(options.from, options.to, granularity);

    const revenueWhere = perimetreCa(
      {
        organizationId: orgId,
        createdAt: { gte: from, lte: to },
      },
      await idsLieuxDEssai(this.prisma),
    );

    const [orders, topItems] = await Promise.all([
      // Les commandes brutes, pas un groupBy SQL : PostgreSQL grouperait en UTC
      // alors qu'un service du soir doit tomber dans la bonne journée locale.
      // Le volume est borné par la fenêtre demandée.
      this.prisma.order.findMany({
        where: revenueWhere,
        select: { createdAt: true, totalCents: true },
      }),
      this.prisma.orderItem.groupBy({
        by: ['productId', 'productNameSnapshot'],
        where: { order: revenueWhere },
        _sum: { quantity: true, lineTotalCents: true },
        orderBy: { _sum: { quantity: 'desc' } },
        take: 10,
      }),
    ]);

    // Toutes les tranches sont pré-remplies à zéro : un jour sans vente est une
    // information, pas un trou. Sans ça, un graphique relierait deux dates
    // éloignées comme si de rien n'était.
    const buckets = new Map<string, { ttc: number; count: number }>();
    for (const start of this.enumerateBuckets(from, to, granularity)) {
      buckets.set(start.toISOString(), { ttc: 0, count: 0 });
    }
    for (const order of orders) {
      const key = this.bucketStart(order.createdAt, granularity).toISOString();
      const bucket = buckets.get(key);
      if (!bucket) continue; // hors fenêtre après arrondi — ignoré
      bucket.ttc += order.totalCents;
      bucket.count += 1;
    }

    const caTtcCents = orders.reduce((sum, o) => sum + o.totalCents, 0);
    const ordersCount = orders.length;
    const ventilation = await ventilationCommandes(this.prisma, revenueWhere, caTtcCents);

    // Le HT d'une TRANCHE est reparti au prorata du taux moyen de la periode.
    // Le detail exact par taux vit dans `revenue.vatBreakdown` : c'est lui qui
    // sert a declarer. Descendre la ventilation jusqu'a chaque journee
    // demanderait de ramener toutes les lignes de trente jours de service --
    // des centaines de milliers, pour une colonne indicative.
    const partHt = caTtcCents === 0 ? 0 : ventilation.htCents / caTtcCents;

    return {
      organizationId: orgId,
      granularity,
      from: from.toISOString(),
      to: to.toISOString(),
      revenue: StatsService.bloc(ventilation),
      ordersCount,
      averageBasket: this.averageBasket(caTtcCents, ventilation.htCents, ordersCount),
      buckets: [...buckets.entries()].map(([startAt, b]) => ({
        startAt,
        caTtcCents: b.ttc,
        caHtCents: Math.round(b.ttc * partHt),
        ordersCount: b.count,
      })),
      topProducts: topItems.map((row) => ({
        productId: row.productId,
        name: row.productNameSnapshot,
        quantity: row._sum.quantity ?? 0,
        revenueCents: row._sum.lineTotalCents ?? 0,
      })),
    };
  }

  /**
   * Fenêtre par défaut selon la granularité : 30 jours, 12 semaines ou 12 mois.
   * Une plage explicite l'emporte ; une plage inversée est remise à l'endroit
   * plutôt que de renvoyer un résultat vide sans explication.
   */
  private resolveRange(
    fromRaw: string | undefined,
    toRaw: string | undefined,
    granularity: PeriodGranularity,
  ): { from: Date; to: Date } {
    const to = this.parseDate(toRaw) ?? new Date();
    let from = this.parseDate(fromRaw);
    if (!from) {
      from = new Date(to);
      if (granularity === 'day') from.setDate(from.getDate() - 29);
      else if (granularity === 'week') from.setDate(from.getDate() - 7 * 11);
      else from.setMonth(from.getMonth() - 11);
    }
    if (from > to) return { from: to, to: from };
    return { from: this.bucketStart(from, granularity), to };
  }

  private parseDate(raw?: string): Date | null {
    if (!raw) return null;
    const d = new Date(raw);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  /** Début de la tranche contenant `date`. Les semaines commencent le lundi. */
  private bucketStart(date: Date, granularity: PeriodGranularity): Date {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    if (granularity === 'week') {
      // getDay() renvoie 0 pour dimanche : on le ramène à 6 pour que la
      // semaine commence lundi, comme partout en restauration.
      const offset = (d.getDay() + 6) % 7;
      d.setDate(d.getDate() - offset);
    } else if (granularity === 'month') {
      d.setDate(1);
    }
    return d;
  }

  private enumerateBuckets(from: Date, to: Date, granularity: PeriodGranularity): Date[] {
    const out: Date[] = [];
    const cursor = this.bucketStart(from, granularity);
    // Borne de sécurité : une plage absurde (dix ans en jours) ne doit pas
    // faire exploser la réponse ni la mémoire.
    const MAX_BUCKETS = 400;
    while (cursor <= to && out.length < MAX_BUCKETS) {
      out.push(new Date(cursor));
      if (granularity === 'day') cursor.setDate(cursor.getDate() + 1);
      else if (granularity === 'week') cursor.setDate(cursor.getDate() + 7);
      else cursor.setMonth(cursor.getMonth() + 1);
    }
    return out;
  }

  // ─── Event detail ─────────────────────────────────────────────

  /**
   * Per-event analytics: revenue, average basket, lifecycle status breakdown
   * and best sellers. 404 if the event is unknown; 403 if the caller is not a
   * manager of the owning org.
   */
  async getEventStats(eventId: string, userId: string): Promise<EventStats> {
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
      select: {
        id: true,
        name: true,
        status: true,
        startAt: true,
        endAt: true,
        organizationId: true,
      },
    });
    if (!event) throw new NotFoundException('Event not found');

    await requireOrgAccess(this.prisma, userId, event.organizationId, MANAGE_ROLES);
    const essais = await idsLieuxDEssai(this.prisma);

    const debutFlaix = debutVentesFlaix();
    const [agg, byStatus, topItems, ventesFlaix] = await Promise.all([
      this.prisma.order.aggregate({
        where: perimetreCa({ eventId }, essais),
        _sum: { totalCents: true },
        _count: { _all: true },
      }),
      this.prisma.order.groupBy({
        by: ['status'],
        where: perimetreCa({ eventId }, essais),
        _count: { _all: true },
      }),
      this.prisma.orderItem.groupBy({
        by: ['productId', 'productNameSnapshot'],
        where: { order: perimetreCa({ eventId }, essais) },
        _sum: { quantity: true, lineTotalCents: true },
        orderBy: { _sum: { quantity: 'desc' } },
        take: 10,
      }),
      ventesFlaixDuClub(this.prisma, event.organizationId, { eventId }, debutFlaix),
    ]);

    // Seed every status to 0 so the UI always renders the full lifecycle.
    const ordersByStatus = Object.values(OrderStatus).reduce(
      (acc, status) => {
        acc[status] = 0;
        return acc;
      },
      {} as Record<OrderStatus, number>,
    );
    for (const row of byStatus) {
      ordersByStatus[row.status] = row._count._all;
    }

    const caTtcCents = agg._sum.totalCents ?? 0;
    const ordersCount = agg._count._all;
    const ventilation = await ventilationCommandes(
      this.prisma,
      perimetreCa({ eventId }, essais),
      caTtcCents,
    );

    const topProducts: TopProduct[] = topItems.map((row) => ({
      productId: row.productId,
      name: row.productNameSnapshot,
      quantity: row._sum.quantity ?? 0,
      revenueCents: row._sum.lineTotalCents ?? 0,
    }));

    return {
      event: {
        id: event.id,
        name: event.name,
        status: event.status,
        startAt: event.startAt.toISOString(),
        endAt: event.endAt.toISOString(),
        organizationId: event.organizationId,
      },
      revenue: StatsService.bloc(ventilation),
      ordersCount,
      averageBasket: this.averageBasket(caTtcCents, ventilation.htCents, ordersCount),
      ordersByStatus,
      topProducts,
      flaix: bilanVentesFlaix(ventesFlaix, debutFlaix),
    };
  }

  // ─── Private helpers ──────────────────────────────────────────

  /**
   * Les lignes de commande d'une organisation, groupees par evenement et par
   * taux de TVA, en une requete.
   *
   * Prisma ne sait pas grouper sur un champ de la relation parente
   * (`order.eventId`) : d'ou le SQL direct. L'alternative -- une requete par
   * evenement -- multiplierait les allers-retours par le nombre de matchs de la
   * saison, sur une page que le gerant ouvre en debut de mois.
   *
   * `::bigint` puis `Number()` : la somme d'une saison depasse la capacite d'un
   * entier 32 bits bien avant d'approcher la limite d'un nombre JavaScript.
   *
   * `${orgId}::uuid` n'est PAS decoratif. Les identifiants sont des colonnes
   * `UUID` en base, alors qu'un parametre de requete arrive en `text` :
   * PostgreSQL refuse la comparaison (`operator does not exist: uuid = text`)
   * et la page Comptabilite tombe en erreur. Le cast porte sur le PARAMETRE et
   * non sur la colonne, pour que l'index reste utilisable.
   */
  private async lignesParEvenement(orgId: string, lieuxDEssai: string[] = []): Promise<Map<string, LigneTva[]>> {
    const rows = await this.prisma.$queryRaw<
      Array<{ eventId: string; vatRateBps: number; ttc: bigint | number }>
    >`
      SELECT o.event_id AS "eventId",
             oi.vat_rate_bps AS "vatRateBps",
             SUM(oi.line_total_cents)::bigint AS "ttc"
        FROM order_items oi
        JOIN orders o ON o.id = oi.order_id
       WHERE o.organization_id = ${orgId}::uuid
         AND o.payment_status::text = 'SUCCEEDED'
         AND o.status::text <> 'CANCELLED'
         AND NOT (o.venue_id = ANY(${lieuxDEssai}::uuid[]))
       GROUP BY 1, 2
       -- Meme perimetre que perimetreCa, ecrit en SQL faute de pouvoir
       -- exprimer cette somme par taux de TVA en Prisma. Voir PERIMETRE_CA_SQL,
       -- garde a cote pour qu'on corrige les deux ensemble.
    `;

    const parEvenement = new Map<string, LigneTva[]>();
    for (const row of rows) {
      const lignes = parEvenement.get(row.eventId) ?? [];
      lignes.push({ vatRateBps: Number(row.vatRateBps), ttcCents: Number(row.ttc) });
      parEvenement.set(row.eventId, lignes);
    }
    return parEvenement;
  }

  /** Le bloc revenu, ventilé par taux, prêt à renvoyer. */
  private static bloc(v: VentilationTva): RevenueBlock {
    return {
      caTtcCents: v.ttcCents,
      caHtCents: v.htCents,
      vatRate: tauxMoyenBps(v) / 10_000,
      vatBreakdown: v.tranches,
    };
  }

  /** Average basket; guards against division by zero on empty scopes. */
  private averageBasket(
    caTtcCents: number,
    caHtCents: number,
    ordersCount: number,
  ): BasketBlock {
    if (ordersCount <= 0) return { htCents: 0, ttcCents: 0 };
    return {
      ttcCents: Math.round(caTtcCents / ordersCount),
      htCents: Math.round(caHtCents / ordersCount),
    };
  }
}
