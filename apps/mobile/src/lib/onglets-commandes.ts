/**
 * « MES COMMANDES » : DEUX ONGLETS, ET « EN COURS » D'ABORD (30/11/2026).
 *
 * Rémi : supprimer « Toutes », garder « En cours » et « Récupérées », et
 * ouvrir l'écran directement sur « En cours » — un filtre naturel : le client
 * voit ce qu'il attend, pas l'historique de la saison.
 *
 * Les commandes qui ne sont ni en cours ni récupérées (annulées, restituées)
 * ne disparaissent pas : elles ferment l'onglet « Récupérées », sous leur
 * propre titre. Une commande ne doit jamais devenir introuvable.
 */
export type Onglet = 'encours' | 'recuperees';

/** L'onglet sur lequel l'écran s'ouvre. */
export const ONGLET_PAR_DEFAUT: Onglet = 'encours';

export interface Rangement<T> {
  /** Reçues, en préparation, prêtes. */
  enCours: T[];
  /** Remises au client. */
  recuperees: T[];
  /** Ni l'un ni l'autre : annulées, restituées. */
  autres: T[];
}

export interface SectionCommandes<T> {
  /** `null` : pas de titre (la section principale de l'onglet). */
  titre: string | null;
  data: T[];
}

/** Le titre des commandes non remises : il dit ce qu'elles sont, exactement. */
export function titreDesAutres(statuts: readonly string[]): string {
  return statuts.every((s) => s === 'CANCELLED' || s === 'cancelled') ? 'Annulées' : 'Annulées ou restituées';
}

export function sectionsDeLOnglet<T>(
  onglet: Onglet,
  r: Rangement<T>,
  titreAutres: string,
): SectionCommandes<T>[] {
  if (onglet === 'encours') return r.enCours.length > 0 ? [{ titre: null, data: r.enCours }] : [];
  return [
    ...(r.recuperees.length > 0 ? [{ titre: null, data: r.recuperees }] : []),
    ...(r.autres.length > 0 ? [{ titre: titreAutres, data: r.autres }] : []),
  ];
}

/** Le nombre affiché sur l'onglet : ce qu'on y trouvera. */
export function compteDeLOnglet<T>(onglet: Onglet, r: Rangement<T>): number {
  return onglet === 'encours' ? r.enCours.length : r.recuperees.length + r.autres.length;
}
