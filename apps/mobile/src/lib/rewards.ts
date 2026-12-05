import type { MouvementRewards } from './api/mobile-api';

/**
 * REWARDS, CÔTÉ APP (05/12/2026, ADR-0021) — l'affichage, sans écran ni réseau.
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
