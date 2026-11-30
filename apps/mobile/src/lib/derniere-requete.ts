/**
 * SEULE LA DERNIÈRE RECHERCHE COMPTE (audit de suivi Codex du 29/11/2026).
 *
 * L'écran des lieux relance une recherche à chaque lettre (après 300 ms) et
 * quand la position arrive. Rien ne disait laquelle était la dernière : si
 * la réponse de « ga » arrivait après celle de « gap », elle l'écrasait. Les
 * reprises sur coupure (`reprise-lecture.ts`) rendaient ce cas plus probable,
 * en faisant vivre une vieille lecture plus longtemps.
 *
 * Lancer une recherche ANNULE la précédente (moins de trafic) et lui donne un
 * numéro : une réponse dont le numéro n'est plus le dernier est ignorée,
 * même si elle arrive quand même.
 */
export interface Requete {
  signal: AbortSignal;
  /** Vrai tant qu'aucune recherche plus récente n'a été lancée. */
  estCourante: () => boolean;
}

export function creerDerniereRequete() {
  let courante: AbortController | null = null;
  let numero = 0;
  return {
    lancer(): Requete {
      courante?.abort();
      const controle = new AbortController();
      courante = controle;
      const moi = ++numero;
      return { signal: controle.signal, estCourante: () => moi === numero };
    },
    /** L'écran s'en va : la recherche en cours est annulée et ignorée. */
    abandonner(): void {
      courante?.abort();
      courante = null;
      numero++;
    },
  };
}
