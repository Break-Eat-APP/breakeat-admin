import type { ImageSourcePropType } from 'react-native';

/**
 * LES AVATARS DU CLIENT (06/12/2026, collection fournie par Rémi).
 *
 * Les images sont livrées avec l'app (`assets/avatars/`, 180 × 180 px, PNG) :
 * une mise à jour à distance suffit, aucune build. Le serveur ne garde que
 * l'identifiant (`User.avatarId`) et refuse un avatar à débloquer
 * (`backend/src/modules/auth/avatars.ts` : les deux listes vont ensemble).
 */
export interface Avatar {
  id: string;
  libelle: string;
  image: ImageSourcePropType;
  /** Montré avec un cadenas, pas encore au choix. */
  aDebloquer: boolean;
}

export const AVATARS: Avatar[] = [
  { id: 'supporter', libelle: 'Supporter', image: require('../../assets/avatars/supporter.png'), aDebloquer: false },
  { id: 'football', libelle: 'Football', image: require('../../assets/avatars/football.png'), aDebloquer: false },
  { id: 'hockey', libelle: 'Hockey', image: require('../../assets/avatars/hockey.png'), aDebloquer: false },
  { id: 'basket', libelle: 'Basket', image: require('../../assets/avatars/basket.png'), aDebloquer: false },
  { id: 'rugby', libelle: 'Rugby', image: require('../../assets/avatars/rugby.png'), aDebloquer: false },
  { id: 'foodie', libelle: 'Foodie', image: require('../../assets/avatars/foodie.png'), aDebloquer: false },
  { id: 'frites', libelle: 'Frites', image: require('../../assets/avatars/frites.png'), aDebloquer: false },
  { id: 'hot-dog', libelle: 'Hot-dog', image: require('../../assets/avatars/hot-dog.png'), aDebloquer: false },
  { id: 'pizza', libelle: 'Pizza', image: require('../../assets/avatars/pizza.png'), aDebloquer: false },
  { id: 'soda', libelle: 'Soda', image: require('../../assets/avatars/soda.png'), aDebloquer: false },
  { id: 'glace', libelle: 'Glace', image: require('../../assets/avatars/glace.png'), aDebloquer: false },
  { id: 'popcorn', libelle: 'Popcorn', image: require('../../assets/avatars/popcorn.png'), aDebloquer: false },
  { id: 'vip-breakeat', libelle: 'VIP BreakEat', image: require('../../assets/avatars/vip-breakeat.png'), aDebloquer: true },
  { id: 'legende-supporter', libelle: 'Légende', image: require('../../assets/avatars/legende-supporter.png'), aDebloquer: true },
  { id: 'all-star', libelle: 'All-Star', image: require('../../assets/avatars/all-star.png'), aDebloquer: true },
  { id: 'chef-breakeat', libelle: 'Chef', image: require('../../assets/avatars/chef-breakeat.png'), aDebloquer: true },
  { id: 'evenement', libelle: 'Événement', image: require('../../assets/avatars/evenement.png'), aDebloquer: true },
  { id: 'collector', libelle: 'Collector', image: require('../../assets/avatars/collector.png'), aDebloquer: true },
];

/** Montré avec un cadenas : à débloquer, et pas encore gagné (06/12/2026, exploits). */
export function avatarVerrouille(avatar: Avatar, debloques: readonly string[] | null | undefined): boolean {
  return avatar.aDebloquer && !(debloques ?? []).includes(avatar.id);
}

/** L'avatar d'un identifiant, ou `null` (vide, inconnu : les initiales s'affichent). */
export function avatarParId(id: string | null | undefined): Avatar | null {
  if (!id) return null;
  return AVATARS.find((a) => a.id === id) ?? null;
}

export type Genre = 'FEMME' | 'HOMME' | 'AUTRE' | 'NON_DIT';

export const GENRES: { valeur: Genre; libelle: string }[] = [
  { valeur: 'FEMME', libelle: 'Femme' },
  { valeur: 'HOMME', libelle: 'Homme' },
  { valeur: 'AUTRE', libelle: 'Autre' },
  { valeur: 'NON_DIT', libelle: 'Je préfère ne pas répondre' },
];

/**
 * L'année de naissance tapée : un nombre plausible (1900 → l'année en cours),
 * `null` pour un champ vide, `undefined` pour une saisie à corriger.
 */
export function lireAnneeNaissance(saisie: string, maintenant: Date = new Date()): number | null | undefined {
  const t = saisie.trim();
  if (t === '') return null;
  if (!/^\d{4}$/.test(t)) return undefined;
  const annee = Number(t);
  return annee >= 1900 && annee <= maintenant.getFullYear() ? annee : undefined;
}
