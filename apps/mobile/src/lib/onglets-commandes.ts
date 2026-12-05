import { plusRecentesDabord } from './ordre-commandes';

/**
 * « MES COMMANDES » : DEUX ONGLETS, ET « EN COURS » D'ABORD (30/11/2026).
 *
 * Rémi : supprimer « Toutes », garder « En cours » et « Récupérées », et
 * ouvrir l'écran directement sur « En cours » — un filtre naturel : le client
 * voit ce qu'il attend, pas l'historique de la saison.
 *
 * UN SEUL FIL DANS « RÉCUPÉRÉES » (05/12/2026, Rémi) : les commandes annulées
 * ou restituées ne sont plus rangées à part, sous les récupérées. Toutes les
 * commandes terminées se suivent dans l'ordre où elles ont été PASSÉES, la
 * plus récente en tête — « comme ça, je n'ai pas besoin de chercher ce qui
 * s'est passé dans mes commandes ». Chaque ticket dit lui-même ce qu'il est
 * (« Annulée » en rouge, talon gris et numéro barré).
 */
export type Onglet = 'encours' | 'recuperees';

/** L'onglet sur lequel l'écran s'ouvre. */
export const ONGLET_PAR_DEFAUT: Onglet = 'encours';

export interface Rangement<T> {
  /** Reçues, en préparation, prêtes. */
  enCours: T[];
  /** Récupérées, annulées ou restituées, mêlées : de la plus récente à la plus ancienne. */
  terminees: T[];
}

/**
 * Range les commandes (BreakEat et Flaix mêlées) : celles en cours d'un côté,
 * toutes les autres de l'autre — chacune triée par date de commande, la plus
 * récente en tête, sans regrouper les annulées.
 */
export function rangerLesCommandes<T>(
  entrees: readonly T[],
  estEnCours: (e: T) => boolean,
  dateDe: (e: T) => string | null | undefined,
): Rangement<T> {
  const triees = plusRecentesDabord([...entrees], dateDe);
  return {
    enCours: triees.filter((e) => estEnCours(e)),
    terminees: triees.filter((e) => !estEnCours(e)),
  };
}

/** Les commandes que montre l'onglet. */
export function commandesDeLOnglet<T>(onglet: Onglet, r: Rangement<T>): T[] {
  return onglet === 'encours' ? r.enCours : r.terminees;
}

/** Le nombre affiché sur l'onglet : ce qu'on y trouvera. */
export function compteDeLOnglet<T>(onglet: Onglet, r: Rangement<T>): number {
  return commandesDeLOnglet(onglet, r).length;
}
