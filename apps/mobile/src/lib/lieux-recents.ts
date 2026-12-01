import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PublicVenue } from '@lib/api/mobile-api';

/**
 * LES DERNIERS LIEUX VUS, GARDÉS SUR LE TÉLÉPHONE (01/12/2026, audit Codex de
 * charge : 2 000 ouvertures au coup d'envoi).
 *
 * À l'ouverture, l'accueil montre AUSSITÔT les lieux de la dernière fois, puis
 * les remplace par ceux du serveur dès qu'ils arrivent. Dans un stade au
 * réseau saturé, le supporter voit son lieu tout de suite au lieu d'un rond
 * qui tourne. Le lien Flaix y est nu.
 *
 * CLOISONNÉE PAR COMPTE (audit Codex du 01/12/2026, 1.7.118) : la liste
 * dépend des événements PRIVÉS que le compte peut voir — un lieu n'ayant que
 * des matchs de groupe n'y figure que pour ses membres. Chaque compte a sa
 * clé, et tout est effacé à la déconnexion (`oublierLieuxRecents`, appelé
 * par `clearAuth`).
 *
 * Seulement la liste « près de toi » (sans recherche), et 6 heures au plus :
 * au-delà, mieux vaut attendre le serveur que montrer un lieu d'hier. La
 * commande, elle, ne se fie jamais à cette copie : le serveur tranche au
 * moment de commander.
 */
const PREFIXE = 'break_eat_lieux_recents';
const cleDuCompte = (compte: string | null) => `${PREFIXE}:${compte ?? '-'}`;
export const AGE_MAX_COPIE_MS = 6 * 60 * 60_000;

export interface CopieLieux {
  enregistreeLe: number;
  lieux: PublicVenue[];
}

/** La copie est-elle encore bonne à montrer ? Pure, testée. */
export function copieUtilisable(copie: unknown, maintenant: number, ageMax = AGE_MAX_COPIE_MS): copie is CopieLieux {
  if (!copie || typeof copie !== 'object') return false;
  const c = copie as Partial<CopieLieux>;
  if (typeof c.enregistreeLe !== 'number' || !Array.isArray(c.lieux) || c.lieux.length === 0) return false;
  const age = maintenant - c.enregistreeLe;
  return age >= 0 && age <= ageMax;
}

export async function lireLieuxRecents(
  compte: string | null,
  maintenant = Date.now(),
): Promise<PublicVenue[] | null> {
  try {
    const brut = await AsyncStorage.getItem(cleDuCompte(compte));
    if (!brut) return null;
    const copie: unknown = JSON.parse(brut);
    return copieUtilisable(copie, maintenant) ? copie.lieux : null;
  } catch {
    return null;
  }
}

/**
 * Change à chaque effacement (relecture Codex de 1.7.118) : une écriture
 * finie APRÈS une déconnexion s'efface elle-même au lieu de recréer la copie.
 */
let generation = 0;

export async function ecrireLieuxRecents(
  lieux: PublicVenue[],
  compte: string | null,
  maintenant = Date.now(),
): Promise<void> {
  if (lieux.length === 0) return;
  const partieA = generation;
  const cle = cleDuCompte(compte);
  try {
    const copie: CopieLieux = { enregistreeLe: maintenant, lieux: lieux.slice(0, 20) };
    await AsyncStorage.setItem(cle, JSON.stringify(copie));
    if (partieA !== generation) {
      await AsyncStorage.removeItem(cle);
      return;
    }
    // La clé de 1.7.112, sans compte : jamais relue, effacée.
    await AsyncStorage.removeItem(PREFIXE);
  } catch {
    // Stockage plein ou indisponible : la copie est un confort, pas un besoin.
  }
}

/** À la DÉCONNEXION : les copies de tous les comptes, et l'ancienne clé. */
export async function oublierLieuxRecents(): Promise<void> {
  generation += 1;
  try {
    const cles = (await AsyncStorage.getAllKeys()).filter((k) => k === PREFIXE || k.startsWith(`${PREFIXE}:`));
    if (cles.length > 0) await AsyncStorage.multiRemove(cles);
  } catch {
    // Au pire, la copie expire seule (6 h) et reste rangée sous son compte.
  }
}
