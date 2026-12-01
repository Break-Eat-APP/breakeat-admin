import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PublicVenue } from '@lib/api/mobile-api';

/**
 * LES DERNIERS LIEUX VUS, GARDÉS SUR LE TÉLÉPHONE (01/12/2026, audit Codex de
 * charge : 2 000 ouvertures au coup d'envoi).
 *
 * À l'ouverture, l'accueil montre AUSSITÔT les lieux de la dernière fois, puis
 * les remplace par ceux du serveur dès qu'ils arrivent. Dans un stade au
 * réseau saturé, le supporter voit son lieu tout de suite au lieu d'un rond
 * qui tourne. Rien de personnel dedans : la liste est la même pour tout le
 * monde (le lien Flaix y est nu).
 *
 * Seulement la liste « près de toi » (sans recherche), et 6 heures au plus :
 * au-delà, mieux vaut attendre le serveur que montrer un lieu d'hier. La
 * commande, elle, ne se fie jamais à cette copie : le serveur tranche au
 * moment de commander.
 */
const CLE = 'break_eat_lieux_recents';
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

export async function lireLieuxRecents(maintenant = Date.now()): Promise<PublicVenue[] | null> {
  try {
    const brut = await AsyncStorage.getItem(CLE);
    if (!brut) return null;
    const copie: unknown = JSON.parse(brut);
    return copieUtilisable(copie, maintenant) ? copie.lieux : null;
  } catch {
    return null;
  }
}

export async function ecrireLieuxRecents(lieux: PublicVenue[], maintenant = Date.now()): Promise<void> {
  if (lieux.length === 0) return;
  try {
    const copie: CopieLieux = { enregistreeLe: maintenant, lieux: lieux.slice(0, 20) };
    await AsyncStorage.setItem(CLE, JSON.stringify(copie));
  } catch {
    // Stockage plein ou indisponible : la copie est un confort, pas un besoin.
  }
}
