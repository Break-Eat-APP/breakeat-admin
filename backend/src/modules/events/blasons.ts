import { nettoyerNomAdversaire } from './adversaire';

/**
 * LES BLASONS AUTOMATIQUES (29/11/2026, demande de Rémi : « une automatisation
 * des logos pour chaque club »).
 *
 * Deux pièces, toutes deux PURES (testées dans `blasons.spec.ts`) :
 *
 *  1. L'ADVERSAIRE LU DANS LE NOM du match : « Gap vs Rouen » → « Rouen ». Le
 *     flux Flaix donne `adversaire: null` (constaté sur le flux réel) ; le nom,
 *     lui, porte presque toujours les deux équipes.
 *  2. LE BLASON TROUVÉ DANS LA BIBLIOTHÈQUE (`blasons_clubs`, tenue par le
 *     super admin) : chaque club adverse est saisi UNE fois, avec ses variantes
 *     de nom ; chaque match contre lui reçoit ensuite son blason tout seul.
 *
 * Règle commune : on COMPLÈTE, on ne remplace jamais. Un adversaire ou un
 * blason posé à la main par le club reste le sien.
 */

/** Un nom ramené à sa forme comparable : « Dragons de Rouen » = « dragonsderouen ». */
export function cleBlason(nom: string | null | undefined): string {
  return (nom ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Les séparateurs d'un nom de match. Avec des ESPACES autour, exprès : un
 * tiret sans espace est un nom composé (« Saint-Étienne »), pas un « contre ».
 */
const SEPARATEUR = /\s+(?:vs\.?|v\.?|contre|–|—|-|\/|x)\s+/i;

/**
 * L'adversaire d'après le nom du match, ou `null` si le nom ne se lit pas
 * comme « équipe A <séparateur> équipe B ».
 *
 * Laquelle des deux ? Celle qui n'est PAS l'équipe à domicile. `domicile`
 * porte les noms connus de l'hôte (l'équipe à domicile donnée par Flaix, le nom
 * du lieu, du club) : une partie qui y figure (« Gap » dans « Les Rapaces de
 * Gap ») est l'hôte. Sans indice, la convention du sport : l'hôte est nommé en
 * premier, l'adversaire en second.
 */
export function adversaireDuNom(nom: string, domicile: (string | null | undefined)[] = []): string | null {
  const parties = nom.split(SEPARATEUR).map((p) => p.trim()).filter(Boolean);
  if (parties.length !== 2) return null;

  const hotes = domicile.map(cleBlason).filter((c) => c.length >= 3);
  const estHote = (partie: string) => {
    const c = cleBlason(partie);
    return c.length >= 3 && hotes.some((h) => h.includes(c) || c.includes(h));
  };

  const [a, b] = parties;
  if (estHote(a) && !estHote(b)) return nettoyerNomAdversaire(b);
  if (estHote(b) && !estHote(a)) return nettoyerNomAdversaire(a);
  return nettoyerNomAdversaire(b);
}

/** Une entrée de la bibliothèque, telle que la recherche en a besoin. */
export interface BlasonConnu {
  nom: string;
  alias: string[];
  logoUrl: string;
}

/**
 * Le blason d'un adversaire, par son nom ou l'une de ses variantes — en
 * comparant les formes normalisées (accents, casse et ponctuation ignorés).
 * `null` si le club n'est pas dans la bibliothèque.
 */
export function trouverBlason(adversaire: string | null | undefined, bibliotheque: readonly BlasonConnu[]): string | null {
  const cle = cleBlason(adversaire);
  if (!cle) return null;
  for (const b of bibliotheque) {
    if (cleBlason(b.nom) === cle || b.alias.some((a) => cleBlason(a) === cle)) return b.logoUrl;
  }
  return null;
}
