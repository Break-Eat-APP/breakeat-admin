import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  CarteVoltClub,
  DefiVoltClub,
  MissionVoltClub,
  RareteVolt,
  VoltClub,
} from './api/mobile-api';

/**
 * VOLT CLUB, CÔTÉ APP (08/12/2026, ADR-0027) — l'affichage, sans écran ni réseau.
 *
 * Les cartes de joueurs d'un club, débloquées par ses défis ; chaque défi
 * compte jusqu'à 5 missions, chaque mission débloque ses cartes. Le serveur
 * calcule tout ; l'app range, formate et fête.
 */

/**
 * Les trois raretés, et le dessin de leur cadre : argent, or, reflet irisé —
 * les mêmes que la console du club (`apps/admin/src/lib/volt-club.ts`), pour
 * que la carte vue par le club soit celle que le client reçoit.
 */
export const RARETES: Record<RareteVolt, { libelle: string; cadre: string[]; texte: string }> = {
  COMMUNE: { libelle: 'Commune', cadre: ['#d9dee4', '#9aa3ad', '#e8ecf0'], texte: '#e5e7eb' },
  RARE: { libelle: 'Rare', cadre: ['#ffe08a', '#d39b00', '#fff1bf'], texte: '#FFD84D' },
  LEGENDAIRE: {
    libelle: 'Légendaire',
    cadre: ['#ff7ad9', '#7a8cff', '#5ef0d2', '#ffd36e'],
    texte: '#FFD84D',
  },
};

export function rareteDe(r: string) {
  return RARETES[r as RareteVolt] ?? RARETES.COMMUNE;
}

/** « 12,50 € », « 20 € » : des centimes, sans décimales inutiles. */
export function eurosCourts(centimes: number): string {
  const e = centimes / 100;
  return Number.isInteger(e) ? `${e} €` : `${e.toFixed(2).replace('.', ',')} €`;
}

/** Où en est une mission, de 0 à 1. Réussie : pleine, quoi que dise la valeur. */
export function avancementMission(m: Pick<MissionVoltClub, 'valeur' | 'seuil' | 'gagne'>): number {
  if (m.gagne) return 1;
  if (m.seuil <= 0) return 0;
  return Math.max(0, Math.min(1, m.valeur / m.seuil));
}

/** « 2 / 3 matchs », « 12,50 € / 20 € », « 1 / 1 commande ». */
export function compteMission(
  m: Pick<MissionVoltClub, 'valeur' | 'seuil' | 'unite' | 'gagne'>,
): string {
  const valeur = m.gagne ? m.seuil : Math.min(m.valeur, m.seuil);
  if (m.unite === 'euros') return `${eurosCourts(valeur)} / ${eurosCourts(m.seuil)}`;
  const mot = m.unite === 'matchs' ? 'match' : 'commande';
  return `${valeur} / ${m.seuil} ${mot}${m.seuil > 1 ? 's' : ''}`;
}

/**
 * La mission à faire maintenant : la première non réussie. Les missions se
 * réussissent dans l'ordre (le serveur compte `gagnes` d'affilée) — celles
 * d'après restent cachées derrière un cadenas.
 */
export function missionEnCours(
  defi: Pick<DefiVoltClub, 'gagnes' | 'niveaux'>,
): MissionVoltClub | null {
  return defi.niveaux[defi.gagnes] ?? null;
}

/** L'album : combien de cartes à soi, sur combien en jeu (les revendues sorties). */
export function compteAlbum(cartes: Pick<CarteVoltClub, 'gagnee' | 'revendue'>[]): {
  gagnees: number;
  total: number;
} {
  return {
    gagnees: cartes.filter((c) => c.gagnee).length,
    total: cartes.filter((c) => !c.revendue).length,
  };
}

/** « 1 carte sur 5 », « 3 cartes sur 6 » : lu au lecteur d'écran. */
export function libelleAlbum(a: { gagnees: number; total: number }): string {
  return `${a.gagnees} carte${a.gagnees > 1 ? 's' : ''} sur ${a.total}`;
}

/** Les cartes d'une mission, dans l'ordre de l'album. */
export function cartesDeMission(
  m: Pick<MissionVoltClub, 'carteIds'>,
  cartes: CarteVoltClub[],
): CarteVoltClub[] {
  const ids = new Set(m.carteIds);
  return cartes.filter((c) => ids.has(c.id));
}

/** Le bouton de revente se montre-t-il ? Carte à soi, programme ouvert, prix > 0. */
export function peutRevendre(
  club: Pick<VoltClub, 'ouvert'>,
  carte: Pick<CarteVoltClub, 'gagnee' | 'valeurRevente'>,
): boolean {
  return club.ouvert && carte.gagnee && carte.valeurRevente > 0;
}

/**
 * LES CARTES À RÉVÉLER — gardées d'un écran à l'autre.
 *
 * Le serveur ne dit « nouvelle » qu'UNE fois : à la lecture qui donne la
 * carte. Si cette lecture est celle de l'écran du lieu (qui affiche l'entrée
 * VOLT CLUB), l'écran VOLT CLUB, ouvert ensuite, ne la verrait plus nouvelle
 * — et la révélation serait perdue. On les garde donc ici jusqu'à ce qu'elles
 * soient montrées : en mémoire (lecture immédiate) ET sur le téléphone (relue
 * par `restaurerNouvelles`). Sans la copie, une app fermée entre le gain et
 * l'écran VOLT CLUB perdait la révélation (audit Codex du 08/12, P2) ; la
 * carte, elle, est au serveur quoi qu'il arrive.
 *
 * Gardé par LIEU, pas par compte : l'écran ne révèle que les cartes que la
 * lecture du serveur dit GAGNÉES par le compte connecté. Un autre compte sur
 * le même téléphone ne verrait donc rien qui ne soit à lui.
 */
const aReveler = new Map<string, Set<string>>();
const cleStockage = (venueId: string) => `volt_club_a_reveler:${venueId}`;

function persister(venueId: string): void {
  const ensemble = aReveler.get(venueId);
  const ecrit =
    ensemble && ensemble.size > 0
      ? AsyncStorage.setItem(cleStockage(venueId), JSON.stringify([...ensemble]))
      : AsyncStorage.removeItem(cleStockage(venueId));
  // Sans stockage, la révélation ne survit pas à une fermeture : rien de grave.
  void Promise.resolve(ecrit).catch(() => undefined);
}

/** Relit celles gardées sur le téléphone (après une fermeture de l'app). */
export async function restaurerNouvelles(venueId: string): Promise<void> {
  try {
    const brut = await AsyncStorage.getItem(cleStockage(venueId));
    const ids: unknown = brut ? JSON.parse(brut) : [];
    if (!Array.isArray(ids)) return;
    const ensemble = aReveler.get(venueId) ?? new Set<string>();
    for (const id of ids) if (typeof id === 'string') ensemble.add(id);
    aReveler.set(venueId, ensemble);
  } catch {
    // Stockage illisible : on fait sans.
  }
}

/** Note les cartes nouvelles d'une lecture ; rend toutes celles qui attendent. */
export function noterNouvelles(
  venueId: string,
  cartes: Pick<CarteVoltClub, 'id' | 'nouvelle'>[],
): string[] {
  const ensemble = aReveler.get(venueId) ?? new Set<string>();
  const avant = ensemble.size;
  for (const c of cartes) if (c.nouvelle) ensemble.add(c.id);
  aReveler.set(venueId, ensemble);
  if (ensemble.size !== avant) persister(venueId);
  return [...ensemble];
}

/** Combien attendent d'être révélées dans ce lieu (pastille de l'entrée). */
export function nombreAReveler(venueId: string): number {
  return aReveler.get(venueId)?.size ?? 0;
}

/** Montrées : on les oublie. */
export function oublierNouvelles(venueId: string): void {
  aReveler.delete(venueId);
  persister(venueId);
}
