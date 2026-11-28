/**
 * LE LIEN DE COMMANDE FLAIX D'UN ÉVÉNEMENT, COMPLÉTÉ (28/11/2026).
 *
 * Rémi : chaque lien d'événement doit porter
 *
 *   ?topbar=0&firstname=[#firstname]&lastname=[#lastname]&mail=[#mail]&phone=[#Votre portable]
 *
 * « automatiquement ». Ce que fait chaque morceau :
 *  · `topbar=0` : la page Flaix s'affiche sans sa barre du haut, dans l'app ;
 *  · les étiquettes : BreakEat les remplace par l'identité du client connecté
 *    (`personnaliser-lien.ts`). Flaix pré-remplit le formulaire, et surtout
 *    reçoit l'e-mail du client, sans lequel sa commande n'apparaît pas dans
 *    « Mes commandes ».
 *
 * La règle : on AJOUTE ce qui manque, on ne remplace JAMAIS ce que le club a
 * mis. Un club qui a écrit `phone=[#phone]` ou `topbar=1` garde son choix.
 *
 * Appelé en trois endroits :
 *  · l'import du flux des matchs (`flux-matchs-flaix.ts`) ;
 *  · l'enregistrement d'un lien collé dans la console (`events.service.ts`) ;
 *  · la REMISE du lien à l'app (`public-venues.controller.ts`). Les liens déjà
 *    enregistrés en base sont ainsi couverts sans migration.
 *
 * Travaille sur le TEXTE, pas avec \`URL\` : \`[#mail]\` contient un « # », qu'un
 * analyseur d'adresse prendrait pour le début d'un fragment.
 */
export const PARAMETRES_LIEN_FLAIX: ReadonlyArray<readonly [string, string]> = [
  ['topbar', '0'],
  ['firstname', '[#firstname]'],
  ['lastname', '[#lastname]'],
  ['mail', '[#mail]'],
  ['phone', '[#Votre portable]'],
];

export function completerLienFlaix(lien: string): string {
  const coupure = lien.indexOf('?');
  const base = coupure === -1 ? lien : lien.slice(0, coupure);
  const requete = coupure === -1 ? '' : lien.slice(coupure + 1);
  const segments = requete.split('&').filter(Boolean);
  const presents = new Set(segments.map((s) => s.split('=')[0].trim().toLowerCase()));
  const manquants = PARAMETRES_LIEN_FLAIX.filter(([cle]) => !presents.has(cle)).map(
    ([cle, valeur]) => `${cle}=${valeur}`,
  );
  if (manquants.length === 0) return lien;
  return `${base}?${[...segments, ...manquants].join('&')}`;
}
