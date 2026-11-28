/**
 * L'AFFICHE OU LE BLASON ? (29/11/2026, Rémi : « je préfère le blason pour les
 * matchs de sport »).
 *
 * Jusqu'ici, l'affiche l'emportait toujours. Or l'import Flaix pose l'image de
 * couverture de Flaix comme affiche sur CHAQUE événement : sur un match de
 * hockey, on voyait cette couverture au lieu du blason de l'adversaire, que la
 * bibliothèque des blasons venait justement de poser.
 *
 * La règle : un match qui a un BLASON d'adversaire le montre (c'est un match
 * de sport) ; l'affiche ne sert qu'à ce qui n'a pas de blason (un concert, un
 * spectacle). Fonction PURE, testée.
 */
export function afficheAMontrer(ev: { posterUrl?: string | null; opponentLogoUrl?: string | null }): string | null {
  if (ev.opponentLogoUrl?.trim()) return null;
  return ev.posterUrl?.trim() || null;
}
