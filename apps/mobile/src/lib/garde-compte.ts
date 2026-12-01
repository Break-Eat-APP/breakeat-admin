import { useCallback, useLayoutEffect, useRef } from 'react';

/**
 * LA FRONTIÈRE DE COMPTE D'UN ÉCRAN (01/12/2026, relecture Codex de 1.7.118).
 *
 * Ranger les copies par compte (1.7.118) ne suffisait pas : un écran resté
 * monté gardait à l'écran les données du compte précédent, et une réponse
 * réseau partie sous le compte A pouvait arriver APRÈS la connexion de B, être
 * affichée et même écrite dans la copie de B. Une fiche de lieu peut contenir
 * les matchs PRIVÉS des groupes de A.
 *
 * Ce crochet fait du changement de compte une nouvelle session pour l'écran :
 *
 *  · `auChangement` est appelé AVANT l'affichage (effet de mise en page) dès
 *    que le compte change — l'écran y vide ce qu'il montrait et relance ;
 *  · `estToujours(compteDeDepart)` dit si le compte qui a lancé une lecture
 *    est encore le compte courant. Chaque réponse s'y soumet avant tout
 *    `setState` et toute écriture de copie.
 *
 * Le compte courant est mis à jour PENDANT le rendu : une réponse qui arrive
 * entre le rendu de B et l'effet est déjà refusée.
 */
export function useGardeCompte(compte: string | null, auChangement: () => void) {
  const courant = useRef(compte);
  courant.current = compte;
  const vu = useRef(compte);
  const rappel = useRef(auChangement);
  rappel.current = auChangement;

  useLayoutEffect(() => {
    if (vu.current === compte) return;
    vu.current = compte;
    rappel.current();
  }, [compte]);

  const estToujours = useCallback((compteDeDepart: string | null) => courant.current === compteDeDepart, []);
  const compteCourant = useCallback(() => courant.current, []);
  return { estToujours, compteCourant };
}
