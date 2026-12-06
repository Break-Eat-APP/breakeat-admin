/**
 * LES RÈGLES DE REWARDS, SANS BASE NI HORLOGE (05/12/2026, ADR-0021).
 *
 * Tout ce qui décide combien d'Éclairs une commande rapporte, et si elle en
 * rapporte, est ici, en fonctions pures : testable sans Prisma, et relu en
 * un seul endroit.
 */

/** Le total Flaix (`total.ttc`, en euros, nombre à virgule) → des centimes entiers. */
export function centimesDepuisTtc(ttc: unknown): number | null {
  if (typeof ttc !== 'number' || !Number.isFinite(ttc) || ttc <= 0) return null;
  return Math.round(ttc * 100);
}

/** Éclairs = total TTC × barème, arrondi à l'Éclair inférieur, calculé en centimes. */
export function eclairsPour(totalTtcCentimes: number, eclairsParEuro: number): number {
  if (totalTtcCentimes <= 0 || eclairsParEuro <= 0) return 0;
  return Math.floor((totalTtcCentimes * eclairsParEuro) / 100);
}

/**
 * La saison sportive d'une date, du 1er juillet au 30 juin, à l'heure de Paris :
 * le 05/12/2026 → « 2026-2027 », le 15/03/2027 → « 2026-2027 ».
 */
export function saisonDe(date: Date): string {
  const parties = new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Europe/Paris',
    year: 'numeric',
    month: 'numeric',
  }).formatToParts(date);
  const annee = Number(parties.find((p) => p.type === 'year')?.value);
  const mois = Number(parties.find((p) => p.type === 'month')?.value);
  const debut = mois >= 7 ? annee : annee - 1;
  return `${debut}-${debut + 1}`;
}

/**
 * `TOTAL_INCONNU` est la seule raison PROVISOIRE : Flaix peut donner le total
 * plus tard (lecture de la liste du client), et la ligne est alors réexaminée
 * (audit Codex du 06/12/2026, P1). `MONTANT_TROP_FAIBLE` (total connu, moins
 * d'un Éclair) est définitive.
 */
export type RaisonIgnoree =
  | 'LIEU_INCONNU'
  | 'PROGRAMME_FERME'
  | 'TOTAL_INCONNU'
  | 'MONTANT_TROP_FAIBLE'
  | 'AVANT_OUVERTURE';

export type Decision =
  | { action: 'CREDITER'; venueId: string; eclairs: number; saison: string }
  | { action: 'IGNORER'; raison: RaisonIgnoree };

export interface ProgrammeLu {
  venueId: string;
  eclairsParEuro: number;
  ouvertLe: Date | null;
}

/**
 * Que faire d'une commande remise ?
 *
 * - lieu introuvable (ou ambigu) → rien, on ne devine pas le portefeuille ;
 * - pas de plan, ou plan fermé → rien ;
 * - remise AVANT l'ouverture du plan → rien (cadre de l'audit, § 4.2) ;
 * - total inconnu → rien POUR L'INSTANT (réexaminé quand Flaix le donne) ;
 * - total connu mais moins d'un Éclair → rien ;
 * - sinon : total × barème, dans la saison de la remise.
 */
export function deciderCredit(params: {
  venueId: string | null;
  programme: ProgrammeLu | null;
  totalTtcCentimes: number | null;
  remiseLe: Date;
}): Decision {
  const { venueId, programme, totalTtcCentimes, remiseLe } = params;
  if (!venueId) return { action: 'IGNORER', raison: 'LIEU_INCONNU' };
  if (!programme || !programme.ouvertLe) return { action: 'IGNORER', raison: 'PROGRAMME_FERME' };
  if (remiseLe.getTime() < programme.ouvertLe.getTime()) {
    return { action: 'IGNORER', raison: 'AVANT_OUVERTURE' };
  }
  if (!totalTtcCentimes || totalTtcCentimes <= 0) return { action: 'IGNORER', raison: 'TOTAL_INCONNU' };
  const eclairs = eclairsPour(totalTtcCentimes, programme.eclairsParEuro);
  if (eclairs <= 0) return { action: 'IGNORER', raison: 'MONTANT_TROP_FAIBLE' };
  return { action: 'CREDITER', venueId, eclairs, saison: saisonDe(remiseLe) };
}

/**
 * LE LIEU BREAKEAT D'UNE COMMANDE FLAIX, PAR SON IDENTIFIANT.
 *
 * Même règle que le nom affiché (`flaix/lieu-commande-flaix.ts`, « Note ta
 * commande ») : d'abord le match importé (`Event.flaixEventId`), le plus sûr ;
 * à défaut le lieu Flaix (`Venue.flaixVenueId`). Un repère qui mène à DEUX de
 * nos lieux ne tranche pas : `null` — créditer le mauvais club serait pire que
 * ne rien créditer, et la ligne « IGNOREE » le garde visible.
 */
export function construireResolveurDeLieu(
  matchs: { flaixEventId: string | null; venueId: string }[],
  lieux: { flaixVenueId: string | null; id: string }[],
): (r: { evenementFlaix: string | null; lieuFlaix: string | null }) => string | null {
  const parMatch = new Map<string, Set<string>>();
  for (const m of matchs) {
    if (!m.flaixEventId) continue;
    parMatch.set(m.flaixEventId, (parMatch.get(m.flaixEventId) ?? new Set()).add(m.venueId));
  }
  const parLieu = new Map<string, Set<string>>();
  for (const l of lieux) {
    if (!l.flaixVenueId) continue;
    parLieu.set(l.flaixVenueId, (parLieu.get(l.flaixVenueId) ?? new Set()).add(l.id));
  }
  const seul = (ids: Set<string> | undefined): string | null => (ids && ids.size === 1 ? [...ids][0] : null);
  return (r) => {
    const duMatch = r.evenementFlaix ? parMatch.get(r.evenementFlaix) : undefined;
    if (duMatch) return seul(duMatch);
    return r.lieuFlaix ? seul(parLieu.get(r.lieuFlaix)) : null;
  };
}
