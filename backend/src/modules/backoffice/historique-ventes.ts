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
