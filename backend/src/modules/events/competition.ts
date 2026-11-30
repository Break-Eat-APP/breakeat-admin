/**
 * LA COMPÉTITION D'UN MATCH (30/11/2026, demande de Rémi : « mettre Coupe de
 * France, Ligue Europa… sous le nom de l'équipe adverse »).
 *
 * Une case de l'événement, facultative, que le club remplit à la main — ou
 * qui se remplit seule quand le NOM du match la porte :
 *
 *   « Le Mans FC vs Lens - Coupe de France »  → Coupe de France
 *   « Le Mans FC vs Lens (Ligue Europa) »      → Ligue Europa
 *   « Coupe de France : Le Mans FC vs Lens »   → Coupe de France
 *
 * Et le nom est lu SANS elle pour trouver l'adversaire : avant, le tiret de
 * « … - Coupe de France » coupait le nom en trois morceaux, l'adversaire
 * n'était pas reconnu et le blason ne s'affichait pas.
 *
 * Seules les compétitions CONNUES sont reconnues : un morceau inconnu après un
 * tiret est une équipe (« Le Mans - Lens »), pas une compétition. Fonction
 * PURE, testée dans `competition.spec.ts`.
 */

/** Une ligne sous le nom de l'adversaire, pas un paragraphe. */
export const LONGUEUR_MAX_COMPETITION = 40;

/**
 * Les compétitions reconnues dans un nom. Les plus longues d'abord : « Ligue
 * Europa Conférence » doit gagner sur « Ligue Europa ». Avec et sans accent :
 * un nom tapé vite n'en a pas toujours.
 */
export const COMPETITIONS_CONNUES = [
  'Ligue Europa Conférence',
  'Ligue Europa Conference',
  'Conference League',
  'Ligue des Champions',
  'Champions League',
  'Ligue Europa',
  'Europa League',
  'Coupe de France',
  'Coupe de la Ligue',
  'Trophée des Champions',
  'Trophee des Champions',
  'Champions Hockey League',
  'Coupe Continentale',
  'Ligue Magnus',
  'Ligue 1',
  'Ligue 2',
  'Match amical',
  'Amical',
  'Play-offs',
  'Playoffs',
  'Demi-finale',
  'Quart de finale',
  'Finale',
] as const;

const echapper = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ALTERNATIVES = COMPETITIONS_CONNUES.map(echapper).join('|');
/**
 * Le complément d'une compétition (« Coupe de France 8e de finale ») : des
 * mots, mais JAMAIS un nouveau séparateur ni un « vs » (audit Codex du
 * 30/11/2026). Sans cette borne, « Le Mans FC - Coupe de France - Lens »
 * donnait la compétition « Coupe de France - Lens » et perdait l'adversaire.
 */
const COMPLEMENT = `(?:(?!\\s+(?:[-–—|·:,]|vs\\.?|v\\.?|contre)\\s)[^()])*?`;
/** Une compétition connue, éventuellement suivie d'un complément. */
const COMPETITION = `(?:${ALTERNATIVES})(?=$|[\\s),])${COMPLEMENT}`;

/** À la fin, entre parenthèses : « … (Ligue Europa) ». */
const FIN_PARENTHESES = new RegExp(`^(.*?\\S)\\s*\\(\\s*(${COMPETITION})\\s*\\)\\s*$`, 'i');
/** À la fin, après un séparateur : « … - Coupe de France », « … | Ligue 1 ». */
const FIN_SEPAREE = new RegExp(`^(.*?\\S)\\s+[-–—|·:,]\\s+(${COMPETITION})\\s*$`, 'i');
/** Au début : « Coupe de France : Le Mans FC vs Lens ». */
const DEBUT = new RegExp(`^\\s*(${COMPETITION})\\s*[-–—|·:]\\s+(.+)$`, 'i');

/** La compétition saisie, nettoyée — `null` quand il n'y a rien à garder. */
export function nettoyerCompetition(saisie: string | null | undefined): string | null {
  const net = saisie?.replace(/\s+/g, ' ').trim();
  return net ? net.slice(0, LONGUEUR_MAX_COMPETITION) : null;
}

/**
 * Le nom du match sans sa compétition, et la compétition — `null` quand le
 * nom n'en porte pas de connue.
 */
export function extraireCompetition(nom: string): { nom: string; competition: string | null } {
  const brut = nom ?? '';
  for (const motif of [FIN_PARENTHESES, FIN_SEPAREE]) {
    const m = brut.match(motif);
    if (m) return { nom: m[1].trim(), competition: nettoyerCompetition(m[2]) };
  }
  const d = brut.match(DEBUT);
  if (d) return { nom: d[2].trim(), competition: nettoyerCompetition(d[1]) };
  return { nom: brut.trim(), competition: null };
}
