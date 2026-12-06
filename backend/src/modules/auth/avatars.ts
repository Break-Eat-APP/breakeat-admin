/**
 * LES AVATARS DU CLIENT (06/12/2026, collection fournie par Rémi).
 *
 * Les images sont livrées AVEC L'APP (`apps/mobile/assets/avatars/`) ; le
 * serveur ne garde que l'identifiant choisi (`User.avatarId`). Les deux listes
 * doivent rester les mêmes que `apps/mobile/src/lib/avatars.ts`.
 *
 *  · De base : au choix dès l'inscription.
 *  · À débloquer : montrés avec un cadenas, refusés ici tant que le client ne
 *    les a pas gagnés par un exploit (`exploits-avatars.ts`, 06/12/2026).
 */
export const AVATARS_DE_BASE = [
  'supporter',
  'football',
  'hockey',
  'basket',
  'rugby',
  'foodie',
  'frites',
  'hot-dog',
  'pizza',
  'soda',
  'glace',
  'popcorn',
] as const;

export const AVATARS_A_DEBLOQUER = [
  'vip-breakeat',
  'legende-supporter',
  'all-star',
  'chef-breakeat',
  'evenement',
  'collector',
] as const;

/** Ce qu'un client peut choisir : la base, plus ce qu'il a gagné (`exploits-avatars.ts`). */
export function avatarChoisissable(id: string, debloques: readonly string[] = []): boolean {
  return (AVATARS_DE_BASE as readonly string[]).includes(id) || (avatarADebloquer(id) && debloques.includes(id));
}

export function avatarADebloquer(id: string): boolean {
  return (AVATARS_A_DEBLOQUER as readonly string[]).includes(id);
}

/** Une année de naissance plausible : entre 1900 et l'année en cours. */
export function anneeNaissancePlausible(annee: number, maintenant: Date = new Date()): boolean {
  return Number.isInteger(annee) && annee >= 1900 && annee <= maintenant.getFullYear();
}
