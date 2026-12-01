import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiRemplacerFavoris } from '@lib/api/mobile-api';
import { useAuthStore } from '@store/auth.store';

/**
 * LES LIEUX FAVORIS, GARDÉS D'UNE OUVERTURE À L'AUTRE.
 *
 * Ils ne vivaient nulle part. Le cœur de l'écran des lieux remplissait un
 * simple `useState`, et tout disparaissait à la fermeture de l'app — le
 * commentaire d'origine le disait, « local pour l'instant, persistance
 * backend à venir », et c'est resté.
 *
 * Tant que personne ne lisait ces favoris, la perte ne se voyait pas : on les
 * reposait en deux touches. Le 06/11/2026, la section « À ne pas manquer » de
 * l'accueil s'est mise à en dépendre — et une section qui se vide à chaque
 * lancement n'existe pas.
 *
 * ── POURQUOI SUR L'APPAREIL, ET PAS SUR LE SERVEUR ───────────────────
 *
 * Un favori côté serveur suivrait le client d'un téléphone à l'autre, et
 * c'est mieux. Mais il demanderait une table, une migration, deux routes —
 * et surtout un COMPTE : or on peut parcourir les lieux sans être connecté,
 * et c'est volontaire. Un favori qui exige de s'inscrire n'est plus un
 * raccourci, c'est un péage.
 *
 * Le stockage local garde donc la fonction utilisable pour tout le monde. La
 * synchronisation entre appareils reste à faire, et se posera le jour où un
 * client en aura deux.
 *
 * ── UNE COPIE SUR LE SERVEUR, QUAND LE CLIENT EST CONNECTÉ (21/11/2026) ──
 *
 * L'original reste ici. Le serveur en reçoit une copie pour une seule raison :
 * qu'une campagne d'un lieu atteigne ceux qui le suivent. Un lieu piloté par
 * Flaix n'a aucune commande BreakEat, et ses campagnes partaient vers zéro
 * appareil. La copie part à chaque enregistrement et à chaque connexion
 * (`App.expo.tsx`) : un cœur posé avant de se connecter arrive donc aussi.
 *
 * ── CE QU'ON GARDE, ET POURQUOI PAS PLUS ─────────────────────────────
 *
 * L'identifiant, le nom et les deux visuels — de quoi dessiner la tuile sans
 * réseau. Rien d'autre : l'heure d'ouverture, le lien du jour et l'événement
 * en cours changent d'une heure à l'autre, et une copie périmée serait pire
 * qu'une absence. Ils se redemandent au serveur à l'ouverture du lieu.
 *
 * ── PAR COMPTE (01/12/2026, décision de Rémi : « par compte e-mail ») ─────
 *
 * Deux personnes sur le même téléphone ne voient plus les favoris l'une de
 * l'autre : chaque compte a sa clé (`break_eat_favoris:<compte>`), et le
 * visiteur sans compte la sienne (`…:-`). Les favoris d'un compte RESTENT
 * sur le téléphone après la déconnexion — ils reviennent quand il se
 * reconnecte ; personne d'autre ne les lit.
 *
 *  · Un cœur posé SANS compte suit le compte qui se connecte ensuite (c'est
 *    presque toujours la même personne) : la liste du visiteur est fusionnée
 *    dans celle du compte, puis effacée.
 *  · L'ancienne liste sans compte (avant ce jour) est rattachée au premier
 *    compte qui la lit — la personne qui utilise le téléphone — puis effacée.
 */

const PREFIXE = 'break_eat_favoris';
/** La clé d'avant le 01/12/2026, sans compte. */
const CLE_SANS_COMPTE = PREFIXE;
const cleDuCompte = (compte: string | null) => `${PREFIXE}:${compte ?? '-'}`;

export interface LieuFavori {
  id: string;
  name: string;
  photoUrl: string | null;
  imageUrl: string | null;
}

/** Ce qu'on accepte de relire. Un enregistrement abîmé est ignoré, pas jeté. */
function estUnFavori(v: unknown): v is LieuFavori {
  if (typeof v !== 'object' || v === null) return false;
  const o = v as Record<string, unknown>;
  return typeof o.id === 'string' && o.id.length > 0 && typeof o.name === 'string';
}

/**
 * Les favoris enregistrés — une liste vide si rien n'a jamais été posé, ou si
 * ce qui l'a été est illisible.
 *
 * ON NE LÈVE JAMAIS. Un stockage corrompu ne doit pas empêcher l'accueil de
 * s'afficher : perdre ses favoris est ennuyeux, ne plus pouvoir commander ne
 * l'est pas du tout.
 */
/** Une liste relue telle quelle ; `null` si la clé est absente. */
async function lireCle(cle: string): Promise<LieuFavori[] | null> {
  const brut = await AsyncStorage.getItem(cle);
  if (!brut) return null;
  const lu: unknown = JSON.parse(brut);
  if (!Array.isArray(lu)) return [];
  // Chaque entrée est validée séparément : une ligne abîmée ne doit pas
  // emporter les autres.
  return lu.filter(estUnFavori).map((f) => ({
    id: f.id,
    name: f.name,
    photoUrl: typeof f.photoUrl === 'string' ? f.photoUrl : null,
    imageUrl: typeof f.imageUrl === 'string' ? f.imageUrl : null,
  }));
}

/** `a` puis ce que `b` ajoute, sans doublon. */
function fusionner(a: LieuFavori[], b: LieuFavori[]): LieuFavori[] {
  const deja = new Set(a.map((f) => f.id));
  return [...a, ...b.filter((f) => !deja.has(f.id))];
}

/**
 * Les favoris DE CE COMPTE (`null` : le visiteur sans compte) — une liste
 * vide si rien n'a jamais été posé, ou si ce qui l'a été est illisible.
 *
 * Pour un compte, y sont rattachés une fois : l'ancienne liste sans compte,
 * et les cœurs posés sans être connecté (voir l'en-tête).
 *
 * ON NE LÈVE JAMAIS. Un stockage corrompu ne doit pas empêcher l'accueil de
 * s'afficher : perdre ses favoris est ennuyeux, ne plus pouvoir commander ne
 * l'est pas du tout.
 */
export async function lireFavoris(compte: string | null): Promise<LieuFavori[]> {
  try {
    const cle = cleDuCompte(compte);
    let liste = (await lireCle(cle)) ?? [];
    let modifiee = false;
    const ancienne = await lireCle(CLE_SANS_COMPTE);
    if (ancienne) {
      liste = fusionner(liste, ancienne);
      modifiee = true;
    }
    if (compte !== null) {
      const duVisiteur = await lireCle(cleDuCompte(null));
      if (duVisiteur) {
        liste = fusionner(liste, duVisiteur);
        modifiee = true;
      }
    }
    if (modifiee) {
      await AsyncStorage.setItem(cle, JSON.stringify(liste));
      await AsyncStorage.removeItem(CLE_SANS_COMPTE);
      if (compte !== null) await AsyncStorage.removeItem(cleDuCompte(null));
    }
    return liste;
  } catch (e: unknown) {
    console.warn('Favoris illisibles, on repart d’une liste vide :', e);
    return [];
  }
}

/**
 * Enregistre la liste DE CE COMPTE, puis en envoie la copie au serveur si ce
 * compte est connecté. Un échec se journalise et ne remonte pas à l'écran.
 */
export async function ecrireFavoris(favoris: readonly LieuFavori[], compte: string | null): Promise<void> {
  try {
    await AsyncStorage.setItem(cleDuCompte(compte), JSON.stringify(favoris));
  } catch (e: unknown) {
    console.warn('Favoris non enregistrés :', e);
  }
  await envoyerFavoris(favoris, compte);
}

/**
 * Envoie la liste au serveur — seulement si CE compte est le compte connecté
 * (jamais la liste d'un compte avec le jeton d'un autre).
 *
 * NE LÈVE JAMAIS : la copie serveur ne sert qu'aux campagnes. Un réseau coupé
 * ne doit ni bloquer le cœur, ni faire perdre le favori sur le téléphone ; la
 * liste entière repart au prochain enregistrement ou à la prochaine connexion.
 */
export async function envoyerFavoris(favoris: readonly LieuFavori[], compte: string | null): Promise<void> {
  const etat = useAuthStore.getState();
  if (!etat.token || compte === null || etat.user?.id !== compte) return;
  try {
    await apiRemplacerFavoris(favoris.map((f) => f.id));
  } catch (e: unknown) {
    console.warn('Favoris non copiés sur le serveur :', e);
  }
}
