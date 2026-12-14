import type { Prisma } from '@prisma/client';
import type { PrismaService } from '../../database/prisma.service';
import { ETATS_FLAIX_SANS_VENTE } from './montants-commande-flaix';

/**
 * LES VENTES FLAIX QUI COMPTENT (14/12/2026, Rémi).
 *
 * Au Dôme de Marseille, à l'Arena d'Aix, chez les Spartiates, c'est Flaix qui
 * encaisse : ces commandes n'ont pas d'`Order` chez nous, elles vivent dans
 * `suivis_commandes_flaix`. « Mes clients » et le tableau de bord du club ne
 * lisaient que les `Order` : tout y restait à 0, match après match.
 *
 * Rémi, le 14/12 : elles comptent À PARTIR DU 01/12/2026 (les essais d'avant
 * restent de côté), et SEULEMENT REMISES — la vente réellement servie, comme
 * pour les Éclairs. La même date vaut pour le CA du back-office (« une seule
 * date »), qui attendait jusque-là `VENTES_FLAIX_DEPUIS` (ADR-0026).
 *
 * `VENTES_FLAIX_DEPUIS` (Railway), si elle est posée et lisible, l'emporte :
 * c'est le jour où le chiffre officiel Flaix sera saisi, pour ne rien compter
 * deux fois.
 *
 * Une seule définition, comme `perimetreCa` pour les commandes BreakEat : trois
 * écrans montrent ce chiffre, ils doivent compter les mêmes commandes.
 */
export const DEBUT_VENTES_FLAIX = '2026-12-01T00:00:00+01:00';

export function debutVentesFlaix(env: NodeJS.ProcessEnv = process.env): Date {
  const brut = env.VENTES_FLAIX_DEPUIS?.trim();
  if (brut && /^\d{4}-\d{2}-\d{2}/.test(brut)) {
    const date = new Date(brut);
    if (!Number.isNaN(date.getTime())) return date;
  }
  return new Date(DEBUT_VENTES_FLAIX);
}

/** Remise, ni annulée ni remboursée, passée depuis le début du comptage. */
export function perimetreVentesFlaix(
  debut: Date = debutVentesFlaix(),
  periode: { du?: Date; au?: Date } = {},
): Prisma.SuiviCommandeFlaixWhereInput {
  const depuis = periode.du && periode.du > debut ? periode.du : debut;
  return {
    remiseLe: { not: null },
    etat: { notIn: ETATS_FLAIX_SANS_VENTE },
    passeeLe: { gte: depuis, ...(periode.au ? { lte: periode.au } : {}) },
  };
}

/**
 * LES LIEUX D'ESSAI (Rémi, 14/12/2026) : « Stade Marie-Marvingt, Le Mans FC,
 * Stade Marcel-Michelin ». Rémi y a passé une cinquantaine de commandes de
 * test, depuis plusieurs comptes ; aucune n'est réelle. Rien de ce qui s'y
 * commande ne compte, quel que soit le compte ou la date.
 *
 * Reconnus par leur NOM (en minuscules, sans accents, tirets lus comme des
 * espaces) : ce sont des noms de stades publics, et le dépôt n'a pas accès aux
 * identifiants de la production. Ajouter un lieu d'essai = ajouter ici un
 * morceau de son nom.
 */
export const LIEUX_D_ESSAI = ['marie marvingt', 'le mans fc', 'marcel michelin'];

function normaliser(nom: string): string {
  return nom
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[-‐‑–—'’]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function estLieuDEssai(nom: string): boolean {
  const n = normaliser(nom);
  return LIEUX_D_ESSAI.some((m) => n.includes(m));
}

/** Les repères Flaix des lieux d'essai : leurs lieux, leurs matchs, chez nous et chez Flaix. */
export interface ReperesDEssai {
  venueIds: Set<string>;
  lieuxFlaix: Set<string>;
  evenementsFlaix: Set<string>;
}

export async function reperesDEssai(prisma: PrismaService): Promise<ReperesDEssai> {
  // Une recherche large en base (un mot de chaque nom), puis la règle exacte ici.
  const candidats = await prisma.venue.findMany({
    where: {
      OR: ['marvingt', 'mans', 'michelin'].map((mot) => ({ name: { contains: mot, mode: 'insensitive' as const } })),
    },
    select: { id: true, name: true, flaixVenueId: true },
  });
  const lieux = candidats.filter((l) => estLieuDEssai(l.name));
  const venueIds = new Set(lieux.map((l) => l.id));
  const lieuxFlaix = new Set(lieux.map((l) => l.flaixVenueId).filter((x): x is string => !!x));
  const evenementsFlaix = new Set<string>();
  if (venueIds.size > 0) {
    const matchs = await prisma.event.findMany({
      where: { venueId: { in: [...venueIds] }, flaixEventId: { not: null } },
      select: { flaixEventId: true },
    });
    for (const m of matchs) if (m.flaixEventId) evenementsFlaix.add(m.flaixEventId);
  }
  return { venueIds, lieuxFlaix, evenementsFlaix };
}

/**
 * La même exclusion en filtre Prisma (le CA du back-office, qui agrège sans
 * rattacher). `notIn` seul écarterait aussi les lignes à repère NULL : d'où le OR.
 */
export function horsEssais(e: ReperesDEssai): Prisma.SuiviCommandeFlaixWhereInput {
  const et: Prisma.SuiviCommandeFlaixWhereInput[] = [];
  if (e.evenementsFlaix.size > 0) {
    et.push({ OR: [{ evenementFlaix: null }, { evenementFlaix: { notIn: [...e.evenementsFlaix] } }] });
  }
  if (e.lieuxFlaix.size > 0) {
    et.push({ OR: [{ lieuFlaix: null }, { lieuFlaix: { notIn: [...e.lieuxFlaix] } }] });
  }
  return et.length > 0 ? { AND: et } : {};
}

/** Une commande Flaix rattachée à un club : ce que les écrans du club en lisent. */
export interface VenteFlaix {
  userId: string;
  venueId: string;
  /** Notre match, quand la commande porte un match importé ; sinon null. */
  eventId: string | null;
  quand: Date;
  /** TTC ; 0 si Flaix ne l'a pas donné (suivi d'avant le 05/12). */
  totalCents: number;
  totalConnu: boolean;
  /** HT, null si une ligne n'avait pas de taux. */
  totalHtCents: number | null;
  numero: string;
  pointDeRetrait: string | null;
}

type MatchLu = { id: string; flaixEventId: string | null; venueId: string; organizationId: string };
type LieuLu = { id: string; flaixVenueId: string | null; organizationId: string };
export type Rattachement = { organizationId: string; venueId: string; eventId: string | null };

/**
 * Partie pure : le club, le lieu et le match d'une commande Flaix.
 *
 * Même règle que les avis et les Éclairs (`regles-rewards.ts`) : d'abord le
 * match importé (`Event.flaixEventId`) ; à défaut le lieu Flaix
 * (`Venue.flaixVenueId`). Un repère qui mène à DEUX de nos lieux ne tranche
 * pas : `null` — une vente ne passe jamais d'un club à un autre par devinette.
 * Un match connu tranche, même ambigu : on ne retombe pas sur le lieu.
 */
export function construireRattachement(
  matchs: MatchLu[],
  lieux: LieuLu[],
): (r: { evenementFlaix: string | null; lieuFlaix: string | null }) => Rattachement | null {
  const parMatch = new Map<string, MatchLu[]>();
  for (const m of matchs) {
    if (!m.flaixEventId) continue;
    parMatch.set(m.flaixEventId, [...(parMatch.get(m.flaixEventId) ?? []), m]);
  }
  const parLieu = new Map<string, LieuLu[]>();
  for (const l of lieux) {
    if (!l.flaixVenueId) continue;
    parLieu.set(l.flaixVenueId, [...(parLieu.get(l.flaixVenueId) ?? []), l]);
  }
  return (r) => {
    const duMatch = r.evenementFlaix ? parMatch.get(r.evenementFlaix) : undefined;
    if (duMatch) {
      const lieuxDuMatch = new Set(duMatch.map((m) => m.venueId));
      if (lieuxDuMatch.size !== 1) return null;
      const m = duMatch[0];
      // Deux de nos matchs pour un seul match Flaix (même lieu) : le lieu est
      // sûr, le match non.
      return {
        organizationId: m.organizationId,
        venueId: m.venueId,
        eventId: duMatch.length === 1 ? m.id : null,
      };
    }
    const duLieu = r.lieuFlaix ? parLieu.get(r.lieuFlaix) : undefined;
    if (!duLieu || duLieu.length !== 1) return null;
    return { organizationId: duLieu[0].organizationId, venueId: duLieu[0].id, eventId: null };
  };
}

/**
 * Les ventes Flaix d'UN club, rattachées à ses lieux et à ses matchs.
 *
 * Trois requêtes : les repères Flaix du club, les commandes qui les portent,
 * puis les repères de TOUS les clubs pour ces commandes — un match importé
 * chez un autre club l'emporte sur notre lieu.
 */
export async function ventesFlaixDuClub(
  prisma: PrismaService,
  orgId: string,
  filtre: { venueId?: string; eventId?: string; du?: Date; au?: Date } = {},
  debut: Date = debutVentesFlaix(),
): Promise<VenteFlaix[]> {
  const [nosMatchs, nosLieux] = await Promise.all([
    prisma.event.findMany({
      where: { organizationId: orgId, flaixEventId: { not: null } },
      select: { flaixEventId: true },
    }),
    prisma.venue.findMany({
      where: { organizationId: orgId, flaixVenueId: { not: null } },
      select: { flaixVenueId: true },
    }),
  ]);
  const idsMatchs = [...new Set(nosMatchs.map((m) => m.flaixEventId).filter((x): x is string => !!x))];
  const idsLieux = [...new Set(nosLieux.map((l) => l.flaixVenueId).filter((x): x is string => !!x))];
  if (idsMatchs.length === 0 && idsLieux.length === 0) return [];

  const suivis = await prisma.suiviCommandeFlaix.findMany({
    where: {
      ...perimetreVentesFlaix(debut, filtre),
      OR: [
        ...(idsMatchs.length ? [{ evenementFlaix: { in: idsMatchs } }] : []),
        ...(idsLieux.length ? [{ lieuFlaix: { in: idsLieux } }] : []),
      ],
    },
    select: {
      userId: true,
      passeeLe: true,
      totalTtcCentimes: true,
      totalHtCentimes: true,
      numero: true,
      pointDeRetrait: true,
      evenementFlaix: true,
      lieuFlaix: true,
    },
  });
  if (suivis.length === 0) return [];
  const essais = await reperesDEssai(prisma);

  const evenements = [
    ...new Set(suivis.map((s) => s.evenementFlaix).filter((x): x is string => !!x)),
  ];
  const lieuxFlaix = [...new Set(suivis.map((s) => s.lieuFlaix).filter((x): x is string => !!x))];
  const [matchs, lieux] = await Promise.all([
    evenements.length
      ? prisma.event.findMany({
          where: { flaixEventId: { in: evenements } },
          select: { id: true, flaixEventId: true, venueId: true, organizationId: true },
        })
      : Promise.resolve([] as MatchLu[]),
    lieuxFlaix.length
      ? prisma.venue.findMany({
          where: { flaixVenueId: { in: lieuxFlaix } },
          select: { id: true, flaixVenueId: true, organizationId: true },
        })
      : Promise.resolve([] as LieuLu[]),
  ]);
  const rattacher = construireRattachement(matchs, lieux);

  const ventes: VenteFlaix[] = [];
  for (const s of suivis) {
    // Un repère d'essai, quel qu'il soit, écarte la commande (Rémi, 14/12).
    if (s.evenementFlaix && essais.evenementsFlaix.has(s.evenementFlaix)) continue;
    if (s.lieuFlaix && essais.lieuxFlaix.has(s.lieuFlaix)) continue;
    const r = rattacher(s);
    if (!r || r.organizationId !== orgId) continue;
    if (essais.venueIds.has(r.venueId)) continue;
    if (filtre.venueId && r.venueId !== filtre.venueId) continue;
    if (filtre.eventId && r.eventId !== filtre.eventId) continue;
    ventes.push({
      userId: s.userId,
      venueId: r.venueId,
      eventId: r.eventId,
      quand: s.passeeLe,
      totalCents: s.totalTtcCentimes ?? 0,
      totalConnu: s.totalTtcCentimes !== null,
      totalHtCents: s.totalHtCentimes,
      numero: s.numero,
      pointDeRetrait: s.pointDeRetrait,
    });
  }
  return ventes;
}

/**
 * Le bilan des ventes Flaix, à côté des chiffres BreakEat (tableau de bord du
 * club, page d'un match). Gardé À PART : la comptabilité du club, elle, reste
 * celle de ce que BreakEat a encaissé.
 */
export interface BilanVentesFlaix {
  /** Le début du comptage (ISO), pour l'écrire à l'écran. */
  depuis: string;
  commandes: number;
  caTtcCents: number;
  /** HT des commandes dont Flaix a donné les taux ; voir `commandesSansHt`. */
  caHtCents: number;
  /** Comptées, mais sans total TTC connu (suivi d'avant le 05/12). */
  commandesSansTotal: number;
  /** Comptées, mais sans HT (une ligne sans taux). */
  commandesSansHt: number;
}

export function bilanVentesFlaix(ventes: VenteFlaix[], debut: Date = debutVentesFlaix()): BilanVentesFlaix {
  return {
    depuis: debut.toISOString(),
    commandes: ventes.length,
    caTtcCents: ventes.reduce((t, v) => t + v.totalCents, 0),
    caHtCents: ventes.reduce((t, v) => t + (v.totalHtCents ?? 0), 0),
    commandesSansTotal: ventes.filter((v) => !v.totalConnu).length,
    commandesSansHt: ventes.filter((v) => v.totalHtCents === null).length,
  };
}
