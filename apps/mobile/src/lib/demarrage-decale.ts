/**
 * CE QUI N'EST PAS URGENT AU DÉMARRAGE PASSE APRÈS LES LIEUX (01/12/2026,
 * audit Codex de charge).
 *
 * À l'ouverture, l'accueil demande ses lieux — c'est ce que le supporter
 * attend. En même temps partaient le signalement de visite, l'enregistrement
 * du jeton push, l'envoi des favoris et le compte de la cloche : cinq
 * requêtes par téléphone au même instant, multipliées par un stade entier au
 * coup d'envoi. Ces quatre-là attendent désormais 3 à 6 secondes, avec un
 * écart tiré au hasard : deux mille téléphones ouverts à la même seconde ne
 * les envoient plus à la même seconde.
 */
export const DELAI_MIN_MS = 3_000;
export const ECART_MAX_MS = 3_000;

/** Le délai d'un téléphone : entre 3 et 6 s. Pure (le hasard est injectable). */
export function delaiDecale(hasard: () => number = Math.random): number {
  const h = Math.min(Math.max(hasard(), 0), 1);
  return Math.round(DELAI_MIN_MS + h * ECART_MAX_MS);
}

/**
 * Lance `taches` après le délai décalé. Rend la fonction qui annule (écran
 * quitté, déconnexion) : rien ne part pour un compte qui n'est plus là.
 */
export function apresLeDemarrage(taches: () => void, hasard: () => number = Math.random): () => void {
  const minuteur = setTimeout(taches, delaiDecale(hasard));
  return () => clearTimeout(minuteur);
}
