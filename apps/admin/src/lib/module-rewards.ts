/**
 * LE MODULE « VOLT CLUB · REWARDS » DE LA CONSOLE (08/12/2026, Rémi).
 *
 * Rewards et VOLT CLUB étaient deux entrées de Configuration. Ils parlent de la
 * même chose — la fidélité du lieu, payée en Éclairs — et VOLT CLUB ne vit
 * pas sans un programme Rewards ouvert. Un seul module, trois sections :
 * le programme et ses paliers (Rewards), la collection des cartes, et la
 * configuration du VOLT CLUB (défis, missions, revente).
 *
 * La section ouverte se lit dans l'adresse (`/rewards?section=cartes`) : un
 * lien gardé ou partagé rouvre la bonne, et l'ancienne adresse `/volt-club`
 * y renvoie.
 */

export type SectionModule = 'rewards' | 'cartes' | 'volt-club';

export const SECTIONS_MODULE: { id: SectionModule; libelle: string; sous: string }[] = [
  {
    id: 'rewards',
    libelle: 'Rewards',
    sous: 'Le programme : son nom, le barème des Éclairs, son ouverture, et les paliers où tes clients les dépensent.',
  },
  {
    id: 'cartes',
    libelle: 'Collection des cartes',
    sous: 'Une carte par joueur : photo, nom, numéro, poste et rareté.',
  },
  {
    id: 'volt-club',
    libelle: 'Configuration VOLT CLUB',
    sous: 'Les défis et leurs missions, qui débloquent les cartes, et ce que tu rends en Éclairs pour une carte revendue.',
  },
];

/** La section demandée par l'adresse (`?section=…`) ; Rewards par défaut, ou si la valeur est inconnue. */
export function lireSection(recherche: string): SectionModule {
  const valeur = new URLSearchParams(recherche).get('section');
  return SECTIONS_MODULE.some((s) => s.id === valeur) ? (valeur as SectionModule) : 'rewards';
}

/** L'adresse d'une section, telle qu'on la pose dans la barre d'adresse. */
export function adresseSection(section: SectionModule): string {
  return section === 'rewards' ? '/rewards' : `/rewards?section=${section}`;
}
