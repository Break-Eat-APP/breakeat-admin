/**
 * LES MONTANTS D'UNE COMMANDE FLAIX, POUR LE CHIFFRE D'AFFAIRES (08/12/2026).
 *
 * Rémi, le 08/12 : « ce sont la même société, pas de différence de CA ; je
 * veux que mes commandes et le CA augmentent lorsque Flaix fait remonter des
 * commandes » (ADR-0026). Une commande Flaix n'a pas d'`Order` chez BreakEat :
 * son total TTC et son HT sont gardés sur le suivi (`suivis_commandes_flaix`)
 * et le tableau de bord du back-office les additionne.
 *
 * Fonctions pures, sans base : testées dans `montants-commande-flaix.spec.ts`.
 */

/**
 * Les états d'un suivi qui ne sont PAS une vente : annulée, remboursée,
 * échouée, expirée. Tous les autres (en attente, en préparation, prête,
 * remise) comptent — Flaix n'envoie une commande qu'une fois payée.
 */
export const ETATS_FLAIX_SANS_VENTE = ['cancelled', 'canceled', 'refunded', 'failed', 'expired'];

/**
 * Le taux de TVA d'une ligne Flaix → un pourcentage. Flaix écrit `10` pour
 * 10 % ; un `0.1` (fraction) est compris aussi. Hors de 0 à 100 : illisible.
 */
export function tauxEnPourcentage(taux: unknown): number | null {
  if (typeof taux !== 'number' || !Number.isFinite(taux) || taux < 0) return null;
  if (taux > 0 && taux < 1) return taux * 100;
  if (taux > 100) return null;
  return taux;
}

/**
 * Le total HORS TAXES d'une commande Flaix, en centimes, ligne par ligne et
 * taux par taux (une bière à 20 % et des frites à 10 % ne se ramènent pas à
 * un taux unique). Null dès qu'une ligne n'a pas de taux lisible, ou s'il
 * n'y a aucune ligne : un HT deviné fausserait la comptabilité.
 */
export function centimesHtDepuisLignes(
  lignes: ReadonlyArray<{ totalTtc: unknown; tauxTva: unknown }> | null | undefined,
): number | null {
  if (!lignes || lignes.length === 0) return null;
  let total = 0;
  for (const l of lignes) {
    const taux = tauxEnPourcentage(l.tauxTva);
    if (taux === null) return null;
    if (typeof l.totalTtc !== 'number' || !Number.isFinite(l.totalTtc)) return null;
    total += Math.round((l.totalTtc * 100) / (1 + taux / 100));
  }
  return total > 0 ? total : null;
}
