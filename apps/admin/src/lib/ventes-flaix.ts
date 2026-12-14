import type { BilanVentesFlaix } from '@/lib/api/admin-client';

/**
 * LES CHIFFRES DU CLUB, BREAKEAT ET FLAIX ENSEMBLE (14/12/2026).
 *
 * Rémi : « tout est à 0 » au Dôme de Marseille, à l'Arena d'Aix, chez les
 * Spartiates — Flaix y encaisse, et le tableau de bord ne lisait que BreakEat.
 * Le serveur rend les ventes Flaix À PART (la comptabilité lit BreakEat seul) ;
 * le tableau de bord et la page d'un match les additionnent ici.
 *
 * Le panier moyen ne divise que par les commandes dont le montant est connu :
 * une commande Flaix sans total le ferait baisser à tort.
 */
export interface ChiffresAvecFlaix {
  caTtcCents: number;
  caHtCents: number;
  commandes: number;
  panierTtcCents: number;
  panierHtCents: number;
  /** Null quand aucune commande Flaix ne compte : les écrans restent comme avant. */
  flaix: BilanVentesFlaix | null;
}

export function avecFlaix(
  base: { revenue: { caTtcCents: number; caHtCents: number }; ordersCount: number },
  flaix: BilanVentesFlaix | undefined,
): ChiffresAvecFlaix {
  const f = flaix && flaix.commandes > 0 ? flaix : null;
  const caTtcCents = base.revenue.caTtcCents + (f?.caTtcCents ?? 0);
  const caHtCents = base.revenue.caHtCents + (f?.caHtCents ?? 0);
  const commandes = base.ordersCount + (f?.commandes ?? 0);
  const avecTtc = commandes - (f?.commandesSansTotal ?? 0);
  const avecHt = commandes - (f?.commandesSansHt ?? 0);
  return {
    caTtcCents,
    caHtCents,
    commandes,
    panierTtcCents: avecTtc > 0 ? Math.round(caTtcCents / avecTtc) : 0,
    panierHtCents: avecHt > 0 ? Math.round(caHtCents / avecHt) : 0,
    flaix: f,
  };
}

/** « depuis le 1er décembre 2026 », pour la ligne sous les chiffres. */
export function depuisLe(iso: string): string {
  const d = new Date(iso);
  const jour = d.toLocaleDateString('fr-FR', { day: 'numeric', timeZone: 'Europe/Paris' });
  const reste = d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric', timeZone: 'Europe/Paris' });
  return `depuis le ${jour === '1' ? '1er' : jour} ${reste}`;
}
