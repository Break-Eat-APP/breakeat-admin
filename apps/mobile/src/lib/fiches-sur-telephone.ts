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
 * serveur dès qu'elle arrive.
 *
 * Rien de personnel dedans (la fiche est la même pour tout un stade, lien
 * Flaix nu). **La commande ne s'y fie jamais** : « Commander » demande sa
 * destination au serveur, au moment du toucher.
 */
const CLE = 'break_eat_fiches_lieux';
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

async function lireTout(maintenant: number): Promise<Rangement> {
  try {
    const brut = await AsyncStorage.getItem(CLE);
    return brut ? fichesValides(JSON.parse(brut), maintenant) : {};
  } catch {
    return {};
  }
}

export async function lireFicheSurTelephone(id: string, maintenant = Date.now()): Promise<PublicVenue | null> {
  return (await lireTout(maintenant))[id]?.lieu ?? null;
}

export async function ecrireFicheSurTelephone(lieu: PublicVenue, maintenant = Date.now()): Promise<void> {
  try {
    const tout = await lireTout(maintenant);
    tout[lieu.id] = { a: maintenant, lieu };
    await AsyncStorage.setItem(CLE, JSON.stringify(fichesValides(tout, maintenant)));
  } catch {
    // Stockage plein ou indisponible : un confort, pas un besoin.
  }
}
