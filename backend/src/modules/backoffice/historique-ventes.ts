/**
 * LES VENTES DE L'ANCIENNE PLATEFORME (01/12/2026, demande de Rémi).
 *
 * Le tableau de bord du back-office montre le chiffre d'affaires et le nombre
 * de commandes DEPUIS L'OUVERTURE de l'app — l'ancienne plateforme comprise
 * (jusqu'au 13/11/2026), « comme si on avait mis à jour le design du
 * back-office ». Ses totaux s'ajoutent aux commandes de la base, sans case à
 * part.
 *
 * Ils viennent de variables d'environnement (Railway), PAS du code : le dépôt
 * est public, et le chiffre d'affaires de la société n'a pas à y être lu.
 * Absentes ou illisibles : zéro — le tableau montre alors la base seule.
 *
 *   HISTORIQUE_CA_TTC_CENTIMES   ex. 123456 pour 1 234,56 €
 *   HISTORIQUE_CA_HT_CENTIMES
 *   HISTORIQUE_COMMANDES
 */
export interface HistoriqueVentes {
  caTtcCents: number;
  caHtCents: number;
  commandes: number;
}

function entierPositif(valeur: string | undefined): number {
  if (!valeur || !/^\d+$/.test(valeur.trim())) return 0;
  const n = Number(valeur.trim());
  return Number.isSafeInteger(n) ? n : 0;
}

export function lireHistoriqueVentes(env: NodeJS.ProcessEnv = process.env): HistoriqueVentes {
  return {
    caTtcCents: entierPositif(env.HISTORIQUE_CA_TTC_CENTIMES),
    caHtCents: entierPositif(env.HISTORIQUE_CA_HT_CENTIMES),
    commandes: entierPositif(env.HISTORIQUE_COMMANDES),
  };
}

/**
 * LES VENTES FLAIX, SEULEMENT SUR CHIFFRES OFFICIELS (08/12/2026, ADR-0026).
 *
 * Rémi, le 08/12, après la 1.7.157 : les commandes Flaix suivies comprenaient
 * des commandes FICTIVES (essais, le Mans) — « tu aurais dû attendre que je te
 * donne les résultats officiels ». Rien de Flaix ne compte donc tant que
 * `VENTES_FLAIX_DEPUIS` n'est pas posée :
 *
 *   HISTORIQUE_FLAIX_CA_TTC_CENTIMES   le CA officiel donné par Flaix,
 *   HISTORIQUE_FLAIX_CA_HT_CENTIMES    arrêté à la date ci-dessous
 *   HISTORIQUE_FLAIX_COMMANDES
 *   VENTES_FLAIX_DEPUIS                ISO, ex. 2026-12-08T00:00:00+01:00 :
 *                                      les commandes Flaix suivies PASSÉES À
 *                                      PARTIR de cette date s'ajoutent (celles
 *                                      d'avant sont dans le chiffre officiel —
 *                                      pas de doublon).
 *
 * Absente ou illisible : aucune commande Flaix suivie ne compte.
 */
export function lireHistoriqueFlaix(env: NodeJS.ProcessEnv = process.env): HistoriqueVentes {
  return {
    caTtcCents: entierPositif(env.HISTORIQUE_FLAIX_CA_TTC_CENTIMES),
    caHtCents: entierPositif(env.HISTORIQUE_FLAIX_CA_HT_CENTIMES),
    commandes: entierPositif(env.HISTORIQUE_FLAIX_COMMANDES),
  };
}

export function lireDebutVentesFlaix(env: NodeJS.ProcessEnv = process.env): Date | null {
  const brut = env.VENTES_FLAIX_DEPUIS?.trim();
  if (!brut || !/^\d{4}-\d{2}-\d{2}/.test(brut)) return null;
  const date = new Date(brut);
  return Number.isNaN(date.getTime()) ? null : date;
}
