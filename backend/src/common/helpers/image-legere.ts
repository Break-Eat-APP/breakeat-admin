/**
 * LA VERSION LÉGÈRE D'UN BLASON PRIS SUR WIKIMEDIA (01/12/2026).
 *
 * Une partie des blasons sont des liens vers le fichier ORIGINAL de
 * Wikipédia : celui de Nice pèse 1,5 Mo, pour une vignette de 44 points.
 * Sur le réseau d'un stade, c'est ce fichier qui faisait attendre l'écran du
 * lieu (« ce n'est pas direct lorsque j'appuie sur le lieu », Rémi).
 *
 * Wikimedia sert chaque image en miniature à une largeur donnée
 * (`/thumb/…/250px-fichier`) : 73 Ko au lieu de 1,5 Mo pour Nice. On la
 * substitue AU MOMENT DE RÉPONDRE — la base garde le lien saisi, et toutes les
 * versions de l'app en profitent sans mise à jour.
 *
 * ⚠️ Wikimedia REFUSE une miniature plus large que l'original. On ne
 * substitue donc qu'une miniature VÉRIFIÉE : la première fois, le lien
 * d'origine part tel quel et la miniature s'éprouve en arrière-plan ; les
 * réponses suivantes la servent si elle a répondu. Un blason ne disparaît
 * jamais à cause de ce mécanisme.
 */

/** Une des largeurs standard de Wikimedia (les autres sont limitées). */
export const LARGEUR_MINIATURE = 250;
const HOTE = 'upload.wikimedia.org';
const EXTENSIONS = /\.(png|jpe?g|gif|webp|svg)$/i;
/** Assez pour tous les blasons d'une saison ; au-delà, on n'éprouve plus. */
const VERIFS_MAX = 2_000;
const DELAI_VERIF_MS = 5_000;
/** Une miniature refusée se réessaie plus tard (Wikimedia peut hoqueter). */
const REESSAI_APRES_MS = 6 * 3600_000;

/**
 * La miniature Wikimedia d'un fichier original, ou `null` si ce lien n'en a
 * pas (autre site, déjà une miniature, extension inconnue).
 */
export function miniatureWikimedia(url: string): string | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' || u.hostname !== HOTE || u.search || u.hash) return null;
  // /wikipedia/<projet>/<a>/<ab>/<fichier>
  const m = /^\/wikipedia\/([a-z-]+)\/([0-9a-f])\/([0-9a-f]{2})\/([^/]+)$/.exec(u.pathname);
  if (!m) return null;
  const [, projet, a, ab, fichier] = m;
  if (!EXTENSIONS.test(fichier) || !ab.startsWith(a)) return null;
  const nom = /\.svg$/i.test(fichier) ? `${fichier}.png` : fichier;
  return `https://${HOTE}/wikipedia/${projet}/thumb/${a}/${ab}/${fichier}/${LARGEUR_MINIATURE}px-${nom}`;
}

type Eprouver = (url: string) => Promise<boolean>;

/** Vraie lecture : la miniature répond 200 et c'est une image. */
const eprouverParDefaut: Eprouver = async (url) => {
  const ctrl = new AbortController();
  const minuteur = setTimeout(() => ctrl.abort(), DELAI_VERIF_MS);
  try {
    const r = await fetch(url, {
      method: 'HEAD',
      signal: ctrl.signal,
      headers: { 'User-Agent': 'BreakEat-images/1.0' },
    });
    return r.ok && (r.headers.get('content-type') ?? '').startsWith('image/');
  } catch {
    return false;
  } finally {
    clearTimeout(minuteur);
  }
};

/** url d'origine → miniature vérifiée, ou date d'un refus. */
const verifiees = new Map<string, { miniature: string } | { refuseeA: number }>();
const enCours = new Set<string>();
let eprouver: Eprouver = eprouverParDefaut;

/**
 * Le lien à envoyer à l'app : la miniature si elle a été vérifiée, sinon le
 * lien d'origine (et la vérification part, une fois, en arrière-plan).
 */
export function imageLegere(url: string | null | undefined, maintenant = Date.now()): string | null {
  if (!url) return url ?? null;
  const connue = verifiees.get(url);
  if (connue && 'miniature' in connue) return connue.miniature;
  if (connue && maintenant - connue.refuseeA < REESSAI_APRES_MS) return url;
  const miniature = miniatureWikimedia(url);
  if (!miniature || enCours.has(url) || verifiees.size >= VERIFS_MAX) return url;
  enCours.add(url);
  void eprouver(miniature)
    .then((ok) => {
      verifiees.set(url, ok ? { miniature } : { refuseeA: Date.now() });
    })
    .catch(() => {
      verifiees.set(url, { refuseeA: Date.now() });
    })
    .finally(() => enCours.delete(url));
  return url;
}

/** Pour les tests. */
export function reglerEpreuvePourTests(f: Eprouver | null): void {
  eprouver = f ?? eprouverParDefaut;
  verifiees.clear();
  enCours.clear();
}
