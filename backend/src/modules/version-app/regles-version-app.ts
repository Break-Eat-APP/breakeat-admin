/**
 * LA VERSION MINIMALE DE L'APP, PILOTÉE PAR LE SERVEUR (07/12/2026, Rémi :
 * « je pousse les mises à jour mais les clients ont toujours les anciennes
 * versions »). Fonctions PURES, testées.
 *
 * On parle ici de la version NATIVE de l'app (1.1.3, 1.1.6…), celle de la
 * build installée depuis l'App Store ou Google Play — pas des mises à jour à
 * distance (1.7.x), qui ne changent que le JavaScript. Par plateforme :
 *
 *  - `minimale` : en dessous, l'app se BLOQUE sur « Mets à jour BreakEat »
 *    (le client garde un accès à sa commande en cours) ;
 *  - `conseillee` : en dessous, l'app le PROPOSE, une fois de temps en temps.
 *
 * Rien n'est réglé (ou version illisible, ou serveur muet) : l'app passe.
 * Une version minimale ne se règle qu'une fois la build PUBLIÉE sur le store
 * de la plateforme — sinon le client est bloqué sans rien à installer.
 */

export type Plateforme = 'ios' | 'android';
export const PLATEFORMES: Plateforme[] = ['ios', 'android'];

export interface ReglagePlateforme {
  minimale: string | null;
  conseillee: string | null;
}

export interface ReglageVersions {
  ios: ReglagePlateforme;
  android: ReglagePlateforme;
  /** Une phrase de plus sur l'écran de mise à jour (facultative). */
  message: string | null;
}

export type StatutVersion = 'a_jour' | 'conseillee' | 'obligatoire';

export const CLE_REGLAGE = 'version_app';
export const MESSAGE_MAX = 200;

export const REGLAGE_VIDE: ReglageVersions = {
  ios: { minimale: null, conseillee: null },
  android: { minimale: null, conseillee: null },
  message: null,
};

const FORME = /^\d{1,4}(\.\d{1,4}){0,3}$/;

/** « 1.1.6 » → [1, 1, 6] ; null si la version n'est pas lisible. */
export function lireVersion(v: unknown): number[] | null {
  if (typeof v !== 'string') return null;
  const t = v.trim();
  if (!FORME.test(t)) return null;
  return t.split('.').map((n) => Number(n));
}

/** −1, 0 ou 1 ; « 1.1 » vaut « 1.1.0 ». */
export function comparerVersions(a: number[], b: number[]): number {
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    if (x !== y) return x < y ? -1 : 1;
  }
  return 0;
}

/** Ce qui est en base, relu prudemment : une valeur abîmée ne bloque personne. */
export function lireReglage(valeur: unknown): ReglageVersions {
  const brut = (valeur && typeof valeur === 'object' ? valeur : {}) as Record<string, unknown>;
  const plateforme = (p: Plateforme): ReglagePlateforme => {
    const r = (brut[p] && typeof brut[p] === 'object' ? brut[p] : {}) as Record<string, unknown>;
    return {
      minimale: lireVersion(r.minimale) ? String(r.minimale).trim() : null,
      conseillee: lireVersion(r.conseillee) ? String(r.conseillee).trim() : null,
    };
  };
  const message = typeof brut.message === 'string' && brut.message.trim() ? brut.message.trim().slice(0, MESSAGE_MAX) : null;
  return { ios: plateforme('ios'), android: plateforme('android'), message };
}

/**
 * Ce que le back-office envoie : refusé avec une phrase si une version est mal
 * écrite, ou si la version minimale dépasse la version conseillée.
 */
export function validerReglage(entree: unknown): { ok: true; reglage: ReglageVersions } | { ok: false; erreur: string } {
  const brut = (entree && typeof entree === 'object' ? entree : {}) as Record<string, unknown>;
  const reglage: ReglageVersions = { ios: { minimale: null, conseillee: null }, android: { minimale: null, conseillee: null }, message: null };
  for (const p of PLATEFORMES) {
    const r = (brut[p] && typeof brut[p] === 'object' ? brut[p] : {}) as Record<string, unknown>;
    for (const champ of ['minimale', 'conseillee'] as const) {
      const v = r[champ];
      if (v === null || v === undefined || (typeof v === 'string' && v.trim() === '')) continue;
      if (!lireVersion(v)) {
        return { ok: false, erreur: `Version ${champ === 'minimale' ? 'minimale' : 'conseillée'} ${p === 'ios' ? 'iOS' : 'Android'} illisible : écris-la comme 1.1.6.` };
      }
      reglage[p][champ] = String(v).trim();
    }
    const min = lireVersion(reglage[p].minimale);
    const cons = lireVersion(reglage[p].conseillee);
    if (min && cons && comparerVersions(min, cons) > 0) {
      return { ok: false, erreur: `${p === 'ios' ? 'iOS' : 'Android'} : la version minimale dépasse la version conseillée.` };
    }
  }
  if (brut.message !== undefined && brut.message !== null) {
    if (typeof brut.message !== 'string') return { ok: false, erreur: 'Le message doit être un texte.' };
    const m = brut.message.trim();
    if (m.length > MESSAGE_MAX) return { ok: false, erreur: `Le message dépasse ${MESSAGE_MAX} caractères.` };
    reglage.message = m || null;
  }
  return { ok: true, reglage };
}

/** Ce que l'app doit faire, pour sa plateforme et sa version. */
export function decisionVersion(
  reglage: ReglageVersions,
  plateforme: unknown,
  version: unknown,
): { statut: StatutVersion; versionMinimale: string | null; versionConseillee: string | null; message: string | null } {
  const p = plateforme === 'ios' || plateforme === 'android' ? plateforme : null;
  const v = lireVersion(version);
  const r = p ? reglage[p] : null;
  const sortie = (statut: StatutVersion) => ({
    statut,
    versionMinimale: r?.minimale ?? null,
    versionConseillee: r?.conseillee ?? null,
    message: statut === 'a_jour' ? null : reglage.message,
  });
  // Plateforme ou version inconnue (web, ancienne app) : on ne bloque jamais.
  if (!r || !v) return sortie('a_jour');
  const min = lireVersion(r.minimale);
  if (min && comparerVersions(v, min) < 0) return sortie('obligatoire');
  const cons = lireVersion(r.conseillee);
  if (cons && comparerVersions(v, cons) < 0) return sortie('conseillee');
  return sortie('a_jour');
}
