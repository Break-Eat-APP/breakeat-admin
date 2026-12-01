import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PublicVenue } from '@lib/api/mobile-api';

/**
 * LES CALENDRIERS DÉJÀ CONSULTÉS, GARDÉS SUR LE TÉLÉPHONE (01/12/2026, retour
 * Codex : « garder les calendriers déjà consultés et les afficher aussitôt au
 * retour, puis les actualiser »).
 *
 * La mémoire (`lieu-en-memoire.ts`) ne survit pas à la fermeture de l'app :
 * un supporter qui rouvre l'app au stade attendait de nouveau son calendrier.
 * La fiche d'un lieu ouvert est donc aussi écrite ici ; à la réouverture,
 * l'écran du lieu la montre tout de suite, puis la remplace par celle du
 * serveur dès qu'elle arrive. **La commande ne s'y fie jamais** :
 * « Commander » demande sa destination au serveur, au moment du toucher.
 *
 * ── CLOISONNÉE PAR COMPTE (audit Codex du 01/12/2026, 1.7.118) ─────────
 *
 * Une fiche n'est PAS la même pour tous : elle contient les événements
 * PRIVÉS que le compte peut voir (ses groupes). Chaque compte a donc sa clé
 * (`…:<compte>`, `…:-` sans compte), une fiche n'est jamais lue pour un
 * autre compte, et toutes sont effacées à la déconnexion
 * (`oublierFichesSurTelephone`, appelé par `clearAuth`).
 */
const PREFIXE = 'break_eat_fiches_lieux';
/** La clé de 1.7.117, sans compte : jamais relue, effacée dès que possible. */
const CLE_SANS_COMPTE = PREFIXE;
const cleDuCompte = (compte: string | null) => `${PREFIXE}:${compte ?? '-'}`;

/** Au-delà, mieux vaut attendre le serveur que montrer le calendrier d'hier. */
export const AGE_MAX_FICHE_MS = 12 * 60 * 60_000;
/** Les derniers lieux ouverts ; on en suit rarement plus. */
export const FICHES_TELEPHONE_MAX = 8;

type Rangement = Record<string, { a: number; lieu: PublicVenue }>;

/** Les fiches encore bonnes, des plus récentes aux plus anciennes. Pure, testée. */
export function fichesValides(brut: unknown, maintenant: number): Rangement {
  if (!brut || typeof brut !== 'object') return {};
  const sortie: Rangement = {};
  const entrees = Object.entries(brut as Record<string, unknown>)
    .filter(([id, v]) => {
      const e = v as { a?: unknown; lieu?: { id?: unknown } } | null;
      if (!e || typeof e.a !== 'number' || !e.lieu || e.lieu.id !== id) return false;
      const age = maintenant - e.a;
      return age >= 0 && age <= AGE_MAX_FICHE_MS;
    })
    .sort(([, x], [, y]) => (y as { a: number }).a - (x as { a: number }).a)
    .slice(0, FICHES_TELEPHONE_MAX);
  for (const [id, v] of entrees) sortie[id] = v as { a: number; lieu: PublicVenue };
  return sortie;
}

async function lireTout(compte: string | null, maintenant: number): Promise<Rangement> {
  try {
    const brut = await AsyncStorage.getItem(cleDuCompte(compte));
    return brut ? fichesValides(JSON.parse(brut), maintenant) : {};
  } catch {
    return {};
  }
}

export async function lireFicheSurTelephone(
  id: string,
  compte: string | null,
  maintenant = Date.now(),
): Promise<PublicVenue | null> {
  return (await lireTout(compte, maintenant))[id]?.lieu ?? null;
}

/**
 * Change à chaque effacement (relecture Codex de 1.7.118) : une écriture
 * commencée AVANT la déconnexion et finie après ne doit pas recréer la copie.
 * Elle renonce si un effacement est passé pendant sa lecture, et s'efface
 * elle-même s'il est passé pendant son écriture.
 */
let generation = 0;

export async function ecrireFicheSurTelephone(
  lieu: PublicVenue,
  compte: string | null,
  maintenant = Date.now(),
): Promise<void> {
  const partieA = generation;
  const cle = cleDuCompte(compte);
  try {
    const tout = await lireTout(compte, maintenant);
    if (partieA !== generation) return;
    tout[lieu.id] = { a: maintenant, lieu };
    await AsyncStorage.setItem(cle, JSON.stringify(fichesValides(tout, maintenant)));
    if (partieA !== generation) {
      await AsyncStorage.removeItem(cle);
      return;
    }
    await AsyncStorage.removeItem(CLE_SANS_COMPTE);
  } catch {
    // Stockage plein ou indisponible : un confort, pas un besoin.
  }
}

/** À la DÉCONNEXION : les fiches de tous les comptes, et l'ancienne clé. */
export async function oublierFichesSurTelephone(): Promise<void> {
  generation += 1;
  try {
    const cles = (await AsyncStorage.getAllKeys()).filter((k) => k === PREFIXE || k.startsWith(`${PREFIXE}:`));
    if (cles.length > 0) await AsyncStorage.multiRemove(cles);
  } catch {
    // Rien à faire de plus : au pire, la copie expire seule (12 h) et reste
    // rangée sous le compte qui l'a vue.
  }
}
