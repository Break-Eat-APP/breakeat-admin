/**
 * LES AVIS NOUVEAUX D'UN CLUB (23/12/2026, Rémi : « une icône de notification
 * sur les avis clients pour chaque lieu, sur leur dashboard à eux… et la
 * section dans le menu de gauche, avec la notif qui s'éclaire directement »).
 *
 * Même principe que la pastille du back-office (1.7.185) : on retient, dans le
 * navigateur, la date du plus récent avis vu ; est « nouveau » ce qui est
 * arrivé après. Le souvenir est PAR LIEU (un super admin passe d'un lieu à
 * l'autre). C'est un confort de lecture, pas une donnée.
 *
 * Différence voulue avec le back-office : un club qui n'a JAMAIS ouvert ses
 * avis voit tous ses avis comme nouveaux — c'est précisément lui qu'on veut
 * faire venir. (Le back-office, ouvert tous les jours par Rémi, partait de zéro.)
 *
 * Fonctions pures, testées dans `avis-nouveaux.spec.ts`.
 */

/** Arrivé après la dernière visite ; jamais venu : tout est nouveau. */
export const estNouveau = (n: { createdAt: string }, vuJusquAu: string | null): boolean =>
  vuJusquAu === null || n.createdAt > vuJusquAu;

export const compterNouveaux = (notes: { createdAt: string }[], vuJusquAu: string | null): number =>
  notes.filter((n) => estNouveau(n, vuJusquAu)).length;

/** Le plus récent des avis : ce que la page retient comme « vu ». */
export const plusRecent = (notes: { createdAt: string }[]): string | null =>
  notes.reduce<string | null>((max, n) => (max === null || n.createdAt > max ? n.createdAt : max), null);

/** Le chiffre de la pastille : rien à zéro, « 99+ » au-delà. */
export const texteDePastille = (n: number): string => (n <= 0 ? '' : n > 99 ? '99+' : String(n));

/** La phrase du bandeau du tableau de bord. */
export const phraseNouveaux = (n: number): string =>
  n === 1 ? '1 nouvel avis client' : `${n > 99 ? '99+' : n} nouveaux avis clients`;

const cle = (orgId: string) => `breakeat_console_avis_vus_jusqu_au:${orgId}`;

/** Signalé quand la page des avis retient une visite : la pastille s'éteint. */
export const EVENEMENT_AVIS_VUS = 'breakeat-console-avis-vus';

export function lireVuJusquAu(orgId: string): string | null {
  try {
    return window.localStorage.getItem(cle(orgId));
  } catch {
    return null;
  }
}

export function retenirVuJusquAu(orgId: string, date: string | null): void {
  if (!orgId || !date) return;
  try {
    window.localStorage.setItem(cle(orgId), date);
    window.dispatchEvent(new Event(EVENEMENT_AVIS_VUS));
  } catch {
    // Navigation privée stricte : la pastille restera allumée, rien ne casse.
  }
}
