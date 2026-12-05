import { createHash } from 'node:crypto';

/**
 * UNE ADRESSE E-MAIL, LISIBLE DANS UN JOURNAL SANS ÊTRE ÉCRITE (04/12/2026).
 *
 * « 0 commande lue » chez Flaix revient (03/12 puis 04/12) : il faut savoir si
 * l'adresse partie dans le lien de commande est LA MÊME que celle sous laquelle
 * on cherche ensuite la commande. Les deux lignes de journal portent donc la
 * même empreinte : huit caractères d'un hachage de l'adresse (en minuscules,
 * sans espaces) et son DOMAINE — `3f2a91c0@privaterelay.appleid.com` dit
 * qu'il s'agit d'une adresse masquée d'Apple sans dire laquelle.
 *
 * `null` → « aucune ».
 */
export function empreinteEmail(email: string | null | undefined): string {
  const propre = email?.trim().toLowerCase() ?? '';
  if (!propre) return 'aucune';
  const arobase = propre.lastIndexOf('@');
  const domaine = arobase >= 0 ? propre.slice(arobase + 1) : '?';
  const hachage = createHash('sha256').update(propre).digest('hex').slice(0, 8);
  return `${hachage}@${domaine}`;
}

/**
 * Le lien porte-t-il une adresse remplie, sans étiquette ? Les trois noms que
 * `personnaliserLien` sait remplir : `mail`, `email`, `courriel`.
 */
export function mailDansLeLien(url: string): boolean {
  const motif = /[?&](?:mail|email|courriel)=([^&#]*)/gi;
  for (let m = motif.exec(url); m; m = motif.exec(url)) {
    let valeur = m[1];
    try {
      valeur = decodeURIComponent(valeur);
    } catch {
      // On garde la valeur brute.
    }
    if (valeur.includes('@') && !valeur.includes('[#')) return true;
  }
  return false;
}
