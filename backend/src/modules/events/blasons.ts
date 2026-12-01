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
 * LES SPORTS d'un club (Rémi, 30/11/2026 : « renseigner le niveau et le type
 * de sport par organisation »). La liste des choix du dashboard et du
 * back-office.
 */
export const SPORTS = ['Football', 'Hockey sur glace', 'Basket', 'Rugby', 'Handball', 'Volley'] as const;

/**
 * Les ligues connues et leur sport : une ligne de la bibliothèque ne dit que sa
 * ligue (« Ligue Magnus ») ; c'est d'ici qu'on sait que c'est du hockey. Une
 * ligue absente n'a pas de sport connu : elle ne départage alors que par son
 * nom.
 */
export const LIGUES_CONNUES: readonly { ligue: string; sport: (typeof SPORTS)[number] }[] = [
  { ligue: 'Ligue 1', sport: 'Football' },
  { ligue: 'Ligue 2', sport: 'Football' },
  { ligue: 'Ligue 3', sport: 'Football' },
  { ligue: 'National', sport: 'Football' },
  { ligue: 'Arkema Première Ligue', sport: 'Football' },
  { ligue: 'Ligue Magnus', sport: 'Hockey sur glace' },
  { ligue: 'Division 1', sport: 'Hockey sur glace' },
  { ligue: 'Division 2', sport: 'Hockey sur glace' },
  { ligue: 'Betclic Élite', sport: 'Basket' },
  { ligue: 'Pro B', sport: 'Basket' },
  { ligue: 'Top 14', sport: 'Rugby' },
  { ligue: 'Pro D2', sport: 'Rugby' },
  { ligue: 'Starligue', sport: 'Handball' },
  { ligue: 'Proligue', sport: 'Handball' },
  { ligue: 'Marmara SpikeLigue', sport: 'Volley' },
];

/** Le sport d'une ligue connue (« ligue magnus » = « Ligue Magnus »), sinon `null`. */
export function sportDeLaLigue(ligue: string | null | undefined): string | null {
  const cle = cleBlason(ligue);
  if (!cle) return null;
  return LIGUES_CONNUES.find((l) => cleBlason(l.ligue) === cle)?.sport ?? null;
}

/**
 * UN SPORT ET UNE LIGUE QUI SE CONTREDISENT (audit Codex du 01/12/2026) :
 * « Hockey sur glace » et « Ligue 1 ». Le message à rendre, ou `null` si les
 * deux s'accordent — ou si la ligue n'est pas connue (texte libre permis).
 */
export function contradictionSportLigue(sport: string | null | undefined, ligue: string | null | undefined): string | null {
  const deLaLigue = sportDeLaLigue(ligue);
  if (!sport?.trim() || !deLaLigue || cleBlason(deLaLigue) === cleBlason(sport)) return null;
  return `La ligue « ${ligue?.trim()} » est une ligue de ${deLaLigue.toLowerCase()}, pas de ${sport.trim().toLowerCase()}.`;
}

/** Ce que le club a dit de lui-même : sa ligue, son sport (facultatifs). */
export interface EquipeHote {
  ligue?: string | null;
  sport?: string | null;
}

/**
 * Le blason d'un adversaire, par son nom ou l'une de ses variantes (formes
 * normalisées : accents, casse et ponctuation ignorés). `null` s'il n'est pas
 * dans la bibliothèque, ou si l'on ne peut pas choisir.
 *
 * `hote` : les noms qui désignent l'équipe qui reçoit (l'hôte lu dans le nom
 * du match, le club, le lieu), dans l'ordre de confiance.
 * `equipe` : la ligue et le sport SAISIS pour le club (30/11/2026) — ils
 * passent avant ce que la bibliothèque laisse deviner.
 *
 * Dans l'ordre :
 *  1. la LIGUE de l'hôte (saisie, sinon devinée) : un seul candidat dans la
 *     même ligue → c'est lui (« Angers » chez les Spartiates → les Ducs) ;
 *  2. le SPORT de l'hôte (saisi, sinon celui de sa ligue) : jamais un club d'un
 *     autre sport (« Rouen » en Coupe de France au Mans → pas les Dragons de
 *     Rouen, le seul « Rouen » de la liste, qui jouent au hockey). Un club de
 *     la même discipline mais d'une autre ligue reste possible (une coupe) ;
 *  3. rien sur l'hôte : un seul candidat → lui ; plusieurs → rien.
 */
export function trouverBlason(
  adversaire: string | null | undefined,
  bibliotheque: readonly BlasonConnu[],
  hote: (string | null | undefined)[] = [],
  equipe: EquipeHote = {},
): string | null {
  const cle = cleBlason(adversaire);
  if (!cle) return null;
  const tous = bibliotheque.filter((b) => correspond(b, cle));
  if (tous.length === 0) return null;

  // LE SPORT SAISI FILTRE D'ABORD (audit Codex du 01/12/2026, 2e passe) : une
  // ligue DEVINÉE par le nom de l'hôte rendait encore le candidat d'un autre
  // sport avant que le sport soit regardé. Même sport, ou sport inconnu (une
  // ligue absente de la liste) : on ne l'écarte pas sans savoir.
  const sportSaisi = equipe.sport?.trim() || null;
  const memeSport = (b: BlasonConnu, sport: string) => {
    const s = sportDeLaLigue(b.ligue);
    return !s || cleBlason(s) === cleBlason(sport);
  };
  const candidats = sportSaisi ? tous.filter((b) => memeSport(b, sportSaisi)) : tous;
  if (candidats.length === 0) return null;

  // La ligue : saisie (si elle ne contredit pas le sport saisi), sinon devinée
  // par les noms de l'hôte — et alors seulement si elle est du sport saisi.
  const ligueSaisie = equipe.ligue?.trim() && !contradictionSportLigue(sportSaisi, equipe.ligue) ? equipe.ligue.trim() : null;
  const devinee = ligueSaisie ? null : ligueDeLHote(hote, bibliotheque);
  const ligue = ligueSaisie || (devinee && !contradictionSportLigue(sportSaisi, devinee) ? devinee : null);
  if (ligue) {
    const dansLaLigue = candidats.filter((b) => cleBlason(b.ligue) === cleBlason(ligue));
    if (dansLaLigue.length === 1) return dansLaLigue[0].logoUrl;
    if (dansLaLigue.length > 1) return null;
  }

  const sport = sportSaisi || sportDeLaLigue(ligue);
  if (sport) {
    const compatibles = candidats.filter((b) => memeSport(b, sport));
    return compatibles.length === 1 ? compatibles[0].logoUrl : null;
  }

  return candidats.length === 1 ? candidats[0].logoUrl : null;
}
