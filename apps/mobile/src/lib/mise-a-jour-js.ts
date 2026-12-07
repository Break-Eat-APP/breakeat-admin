import { Platform } from 'react-native';
import * as Updates from 'expo-updates';

/**
 * LES MISES À JOUR À DISTANCE, SANS ATTENDRE LE PROCHAIN LANCEMENT (07/12/2026).
 *
 * `expo-updates` télécharge la nouvelle version au lancement, mais ne
 * l'applique qu'au lancement SUIVANT — et un client qui laisse l'app en
 * arrière-plan garde l'ancienne des jours. Ici, l'app cherche et télécharge
 * à chaque retour au premier plan ; `relancer` l'applique (l'appelant décide
 * quand : `relanceAutorisee` de `version-app.ts`).
 *
 * Jamais sur le web (toujours à jour) ni en développement. Aucune erreur ne
 * remonte : sans réseau, on réessaiera plus tard.
 */

let prete = false;
let enCours = false;

const actif = () => Platform.OS !== 'web' && !__DEV__ && Updates.isEnabled;

/** La version de la BUILD installée (1.1.6…) : `runtimeVersion` = version de l'app (`app.config.js`). */
export function versionNative(): string | null {
  if (Platform.OS === 'web') return null;
  return Updates.runtimeVersion ?? null;
}

/** Cherche une mise à jour à distance et la télécharge ; vrai si une est prête. */
export async function chercherMiseAJourJs(): Promise<boolean> {
  if (!actif() || prete || enCours) return prete;
  enCours = true;
  try {
    const r = await Updates.checkForUpdateAsync();
    if (r.isAvailable) {
      const f = await Updates.fetchUpdateAsync();
      if (f.isNew) prete = true;
    }
  } catch {
    // Réseau du stade, serveur d'Expo : on réessaiera au prochain retour.
  } finally {
    enCours = false;
  }
  return prete;
}

export const miseAJourJsPrete = () => prete;

/** Applique la mise à jour téléchargée (l'app redémarre sur l'accueil). */
export async function relancer(): Promise<void> {
  if (!actif() || !prete) return;
  try {
    await Updates.reloadAsync();
  } catch {
    // Rien de grave : elle s'appliquera au prochain lancement.
  }
}
