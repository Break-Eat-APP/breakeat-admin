import { nettoyerNomAdversaire } from './adversaire';
import { extraireCompetition } from './competition';

/**
 * LES BLASONS AUTOMATIQUES (29/11/2026, demande de Rémi : « une automatisation
 * des logos pour chaque club »).
 *
 * Deux pièces, toutes deux PURES (testées dans `blasons.spec.ts`) :
 *
 *  1. L'ADVERSAIRE LU DANS LE NOM du match : « Gap vs Rouen » → « Rouen ». Le
 *     flux Flaix donne `adversaire: null` (constaté sur le flux réel) ; le nom,
 *     lui, porte presque toujours les deux équipes.
 *  2. LE BLASON TROUVÉ DANS LA BIBLIOTHÈQUE (`blasons_clubs`, tenue par le
 *     super admin) : chaque club adverse est saisi UNE fois, avec ses variantes
 *     de nom ; chaque match contre lui reçoit ensuite son blason tout seul.
 *
 * LA LIGUE (29/11/2026) : « Angers », « Nice » et « Marseille » existent en
 * Ligue 1 ET en Ligue Magnus. Le blason se cherche donc dans la ligue de
 * l'HÔTE (Gap → Magnus, Le Mans → Ligue 1). Toujours ambigu : on ne devine pas.
 *
 * Règle commune : on COMPLÈTE, on ne remplace jamais. Un adversaire ou un
 * blason posé à la main par le club reste le sien.
 */

/**
 * L'ARTICLE DU DÉBUT NE COMPTE PAS (30/11/2026) : « Les Rapaces de Gap » (le
 * nom du lieu) et « Rapaces de Gap » (la bibliothèque) sont le même club. Sans
 * cela, l'hôte d'un match des Spartiates ou des Rapaces n'était pas reconnu,
 * la ligue restait inconnue, et un adversaire ambigu (« Angers », « Nice »,
 * « Marseille ») ne recevait aucun blason.
 */
const ARTICLE_DE_TETE = /^\s*(?:(?:les|le|la)\s+|l['’]\s*)/;

/** Un nom ramené à sa forme comparable : « Les Dragons de Rouen » = « dragonsderouen ». */
export function cleBlason(nom: string | null | undefined): string {
  return (nom ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(ARTICLE_DE_TETE, '')
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Les séparateurs d'un nom de match. Avec des ESPACES autour, exprès : un
 * tiret sans espace est un nom composé (« Saint-Étienne »), pas un « contre ».
 */
const SEPARATEUR = /\s+(?:vs\.?|v\.?|contre|–|—|-|\/|x)\s+/i;

/**
 * Les deux équipes d'après le nom du match : l'hôte et l'adversaire, ou `null`
 * si le nom ne se lit pas comme « équipe A <séparateur> équipe B ».
 *
 * L'hôte est la partie qui figure dans les noms connus du lieu (l'équipe à
 * domicile donnée par Flaix, le nom du lieu, du club : « Gap » dans « Les
 * Rapaces de Gap »). Sans indice, la convention du sport : l'hôte est nommé en
 * premier.
 */
export function equipesDuNom(
  nom: string,
  domicile: (string | null | undefined)[] = [],
): { hote: string; adversaire: string } | null {
  // Sans sa compétition (30/11/2026) : le tiret de « … - Coupe de France »
  // coupait le nom en trois, et l'adversaire n'était pas reconnu.
  const parties = extraireCompetition(nom).nom.split(SEPARATEUR).map((p) => p.trim()).filter(Boolean);
  if (parties.length !== 2) return null;

  const hotes = domicile.map(cleBlason).filter((c) => c.length >= 3);
  const estHote = (partie: string) => {
    const c = cleBlason(partie);
    return c.length >= 3 && hotes.some((h) => h.includes(c) || c.includes(h));
  };

  const [a, b] = parties;
  const [hote, adversaire] = estHote(b) && !estHote(a) ? [b, a] : [a, b];
  const net = nettoyerNomAdversaire(adversaire);
  return net ? { hote, adversaire: net } : null;
}

/** L'adversaire seul (voir `equipesDuNom`). */
export function adversaireDuNom(nom: string, domicile: (string | null | undefined)[] = []): string | null {
  return equipesDuNom(nom, domicile)?.adversaire ?? null;
}

/** Une entrée de la bibliothèque, telle que la recherche en a besoin. */
export interface BlasonConnu {
  nom: string;
  alias: string[];
  logoUrl: string;
  /** « Ligue 1 », « Ligue Magnus »… : départage deux clubs de même nom. */
  ligue?: string | null;
}

const correspond = (b: BlasonConnu, cle: string) =>
  cleBlason(b.nom) === cle || b.alias.some((a) => cleBlason(a) === cle);

/**
 * La ligue de l'hôte : la première des pistes (l'hôte lu dans le nom, puis les
 * noms du lieu et du club) qui désigne UN seul club de la bibliothèque.
 */
function ligueDeLHote(pistes: (string | null | undefined)[], bibliotheque: readonly BlasonConnu[]): string | null {
  for (const piste of pistes) {
    const cle = cleBlason(piste);
    if (!cle) continue;
    const trouves = bibliotheque.filter((b) => correspond(b, cle));
    const ligues = [...new Set(trouves.map((b) => b.ligue).filter((l): l is string => !!l))];
    if (ligues.length === 1) return ligues[0];
  }
  return null;
}

/**
 * Le blason d'un adversaire, par son nom ou l'une de ses variantes (formes
 * normalisées : accents, casse et ponctuation ignorés). `null` s'il n'est pas
 * dans la bibliothèque — ou s'il est AMBIGU (deux clubs de même nom) et que la
 * ligue de l'hôte ne permet pas de choisir.
 *
 * `hote` : les noms qui désignent l'équipe qui reçoit (l'hôte lu dans le nom
 * du match, le club, le lieu), dans l'ordre de confiance.
 */
export function trouverBlason(
  adversaire: string | null | undefined,
  bibliotheque: readonly BlasonConnu[],
  hote: (string | null | undefined)[] = [],
): string | null {
  const cle = cleBlason(adversaire);
  if (!cle) return null;
  const candidats = bibliotheque.filter((b) => correspond(b, cle));
  if (candidats.length === 0) return null;
  if (candidats.length === 1) return candidats[0].logoUrl;

  const ligue = ligueDeLHote(hote, bibliotheque);
  const dansLaLigue = ligue ? candidats.filter((b) => b.ligue === ligue) : [];
  return dansLaLigue.length === 1 ? dansLaLigue[0].logoUrl : null;
}
