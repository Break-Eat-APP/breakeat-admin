/**
 * L'ADRESSE D'UNE REQUÊTE, SANS CE QUI DONNE UN ACCÈS (22/12/2026, audit du
 * bon partagé).
 *
 * Plusieurs routes portent leur droit d'accès DANS le chemin : le code d'un bon
 * envoyé à un proche, le jeton d'une commande Flaix, le code d'une addition
 * partagée, celui d'une carte VOLT ou d'un parrainage. Quiconque lit le journal
 * les lirait aussi. On garde la forme de la route (assez pour diagnostiquer)
 * et on masque la valeur ; la chaîne de requête, qui peut porter une adresse
 * ou un code, est retirée.
 */
const SEGMENTS_SECRETS =
  /(\/(?:bons|order-splits|flaix\/commandes|operateur\/carte|referral)\/)[^/?#]+/g;

export function cheminSansSecret(url: string | undefined | null): string {
  if (!url) return '';
  const [chemin, requete] = url.split('?', 2);
  const masque = chemin.replace(SEGMENTS_SECRETS, '$1•••');
  return requete === undefined ? masque : `${masque}?…`;
}
