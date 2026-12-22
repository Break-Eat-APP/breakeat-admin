import { APP_STORE_ID, PACKAGE_ANDROID } from './fiche-store';

/**
 * LA VERSION DE L'APP, CÔTÉ TÉLÉPHONE (07/12/2026, Rémi : « je pousse les mises
 * à jour mais les clients ont toujours les anciennes versions »). Fonctions
 * PURES, testées.
 *
 * Deux choses différentes :
 *  1. la BUILD du store (1.1.3 → 1.1.6) : le serveur dit si elle est encore
 *     prise en charge (`GET /app/version`, réglé dans le back-office) — en
 *     dessous de la minimale, l'app se bloque sur « Mets à jour BreakEat » ;
 *  2. les MISES À JOUR À DISTANCE (1.7.x) : téléchargées en fond, elles ne
 *     s'appliquaient qu'au prochain lancement complet, que beaucoup de clients
 *     ne font jamais (l'app reste en arrière-plan des jours). L'app relance
 *     désormais d'elle-même quand le client revient après une absence, hors
 *     commande et paiement (`relanceAutorisee`).
 */

export type StatutVersion = 'a_jour' | 'conseillee' | 'obligatoire';

export interface DecisionVersion {
  statut: StatutVersion;
  versionMinimale: string | null;
  versionConseillee: string | null;
  message: string | null;
}

/** « J'ai une commande en cours » : l'écran bloquant se retire 30 minutes. */
export const PAUSE_COMMANDE_MS = 30 * 60_000;
/** La version conseillée se repropose tous les 3 jours, pas à chaque ouverture. */
export const RAPPEL_CONSEILLEE_MS = 3 * 24 * 3600_000;
/** On relit la décision du serveur au plus toutes les 10 minutes. */
export const RELECTURE_VERSION_MS = 10 * 60_000;
/** Une mise à jour à distance prête s'applique au retour après 10 minutes d'absence. */
export const ABSENCE_AVANT_RELANCE_MS = 10 * 60_000;

/**
 * Les écrans où l'app ne se relance jamais d'elle-même et ne se bloque pas :
 * une commande, un paiement, une récompense, une connexion en cours.
 */
export const ECRANS_SANS_INTERRUPTION = new Set([
  'Login',
  'MotDePasseOublie',
  'FlaixOrder',
  'Checkout',
  'Recompense',
  'Cart',
  'SlotSelector',
  'SupplierCatalog',
  'OrderConfirmation',
  'OrderTracking',
  'SuiviFlaix',
  'Split',
  'Bon',
]);

/** Ce qu'il faut montrer maintenant : l'écran bloquant, la proposition, ou rien. */
export function aMontrer(
  decision: DecisionVersion | null,
  etat: { pauseJusqua: number | null; conseilleeVue: { version: string; le: number } | null },
  maintenant: number,
): 'obligatoire' | 'conseillee' | null {
  if (!decision) return null;
  if (decision.statut === 'obligatoire') {
    return etat.pauseJusqua && etat.pauseJusqua > maintenant ? null : 'obligatoire';
  }
  if (decision.statut === 'conseillee') {
    const vue = etat.conseilleeVue;
    if (vue && vue.version === (decision.versionConseillee ?? '') && maintenant - vue.le < RAPPEL_CONSEILLEE_MS) return null;
    return 'conseillee';
  }
  return null;
}

/** Relancer l'app pour appliquer une mise à jour à distance déjà téléchargée ? */
export function relanceAutorisee(p: { prete: boolean; absentDepuisMs: number | null; ecran: string | undefined }): boolean {
  if (!p.prete || p.absentDepuisMs === null || p.absentDepuisMs < ABSENCE_AVANT_RELANCE_MS) return false;
  return !p.ecran || !ECRANS_SANS_INTERRUPTION.has(p.ecran);
}

/** La fiche BreakEat du store, pour installer la nouvelle version. */
export function lienMiseAJour(os: string): { app: string; web: string } | null {
  if (os === 'ios') {
    return { app: `itms-apps://apps.apple.com/app/id${APP_STORE_ID}`, web: `https://apps.apple.com/app/id${APP_STORE_ID}` };
  }
  if (os === 'android') {
    return { app: `market://details?id=${PACKAGE_ANDROID}`, web: `https://play.google.com/store/apps/details?id=${PACKAGE_ANDROID}` };
  }
  return null;
}

export const nomDuStore = (os: string): string => (os === 'android' ? 'Google Play' : "l'App Store");
