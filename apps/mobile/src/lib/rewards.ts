import type { MouvementRewards } from './api/mobile-api';

/**
 * REWARDS, CÔTÉ APP (05/12/2026, ADR-0021 ; paliers le 06/12) — l'affichage, sans écran ni réseau.
 */

/** « 1 660 » : l'espace des milliers, comme partout en français. */
export function formaterEclairs(n: number): string {
  return Math.trunc(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

/** « +148 », « −120 » : le signe se lit avant le nombre. */
export function eclairsSignes(n: number): string {
  if (n > 0) return `+${formaterEclairs(n)}`;
  if (n < 0) return `−${formaterEclairs(-n)}`;
  return '0';
}

/** La ligne d'historique, au tutoiement. */
export function libelleMouvement(m: Pick<MouvementRewards, 'type' | 'numero' | 'motif'>): string {
  const commande = m.numero ? `commande n° ${m.numero}` : 'une commande';
  switch (m.type) {
    case 'GAIN':
      return `Gagnés sur ta ${commande}`;
    case 'ANNULATION':
      return `Repris : remise annulée (${commande})`;
    case 'DEPENSE':
      return m.motif ? `Récompense : ${m.motif}` : 'Récompense remise';
    case 'REVENTE_CARTE':
      return m.motif ? `Carte revendue : ${m.motif}` : 'Carte revendue au club';
    default:
      return m.motif ? `Correction : ${m.motif}` : 'Correction';
  }
}

/**
 * L'éclair à côté du profil : seulement pour un client connecté, et seulement
 * si au moins un lieu a ouvert son programme. Sans aucun, ce serait un bouton
 * vers une page vide.
 */
export function montrerEclairDuProfil(connecte: boolean, programmesOuverts: number | null | undefined): boolean {
  return connecte && (programmesOuverts ?? 0) > 0;
}

/**
 * Où en est la frise, de 0 à 1. Les paliers y sont posés à égale distance
 * (le premier au premier cran, le dernier au bout) : un palier à 1 000 ne
 * rejette pas les autres dans un coin. Entre deux paliers, on avance au
 * prorata des Éclairs.
 */
export function avancementFrise(seuils: number[], disponible: number): number {
  const tries = [...seuils].filter((s) => s > 0).sort((a, b) => a - b);
  const n = tries.length;
  if (n === 0 || disponible <= 0) return 0;
  if (disponible >= tries[n - 1]) return 1;
  let avant = 0;
  for (let i = 0; i < n; i += 1) {
    if (disponible < tries[i]) {
      const part = (disponible - avant) / (tries[i] - avant);
      return (i + part) / n;
    }
    avant = tries[i];
  }
  return 1;
}

/** « 14:05 » : ce qu'il reste avant que la récompense expire. */
export function tempsRestant(fin: string, maintenant: number): string {
  const ms = Math.max(0, new Date(fin).getTime() - maintenant);
  const min = Math.floor(ms / 60_000);
  const sec = Math.floor((ms % 60_000) / 1000);
  return `${min}:${String(sec).padStart(2, '0')}`;
}

/** « K7M Q2P » : le code de secours, coupé en deux pour se dire au comptoir. */
export function codeLisible(code: string): string {
  return code.length === 6 ? `${code.slice(0, 3)} ${code.slice(3)}` : code;
}

/**
 * L'icône d'un produit sans image, d'après son nom (Ionicons). Elle flotte
 * sur la carte du palier, sans fond rond (Rémi, 06/12/2026).
 */
export function iconeProduit(nom: string): 'cafe' | 'beer' | 'water' | 'wine' | 'fast-food' | 'pizza' | 'ice-cream' | 'restaurant' | 'gift' {
  const n = nom
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
  if (/cafe|the\b|chocolat|expresso|espresso/.test(n)) return 'cafe';
  if (/biere|pression|demi|pinte/.test(n)) return 'beer';
  if (/vin|champagne|cocktail/.test(n)) return 'wine';
  if (/eau|soda|coca|jus|limonade|boisson|canette/.test(n)) return 'water';
  if (/pizza/.test(n)) return 'pizza';
  if (/glace|gaufre|crepe|dessert|cookie|churros|bonbon/.test(n)) return 'ice-cream';
  if (/hot.?dog|burger|frite|sandwich|panini|nugget|kebab|wrap|croque/.test(n)) return 'fast-food';
  if (/menu|plat|formule/.test(n)) return 'restaurant';
  return 'gift';
}
