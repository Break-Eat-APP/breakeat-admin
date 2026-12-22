import { randomInt } from 'node:crypto';
import { statutWidget } from '../flaix/etat-widget-flaix';

/**
 * LE BON ENVOYÉ À UN PROCHE (22/12/2026, 1.7.180) — les règles, sans base.
 *
 * Le client envoie un lien à celui qui va chercher sa commande. La page que
 * ce lien ouvre est PUBLIQUE : elle ne montre que ce qu'il faut au comptoir
 * (numéro, point de retrait, contenu, état en direct). Ni nom, ni e-mail, ni
 * téléphone, ni prix, ni reçu.
 */

/** L'état que la page montre. */
export type EtatBon = 'envoyee' | 'preparation' | 'prete' | 'remise' | 'annulee';

export interface ArticleBon {
  nom: string;
  quantite: number;
}

/** Ce que la page publique reçoit — et RIEN d'autre. */
export interface VueBon {
  numero: string;
  etat: EtatBon;
  lieu: string | null;
  pointDeRetrait: string | null;
  articles: ArticleBon[];
  /** L'heure de retrait annoncée au client (ISO), tant que la commande n'est pas prête. */
  retraitAnnonce: string | null;
  /** Quand la commande a été remise (ISO). */
  remiseLe: string | null;
  /** Jusqu'à quand le lien répond (ISO). */
  expireLe: string;
}

/**
 * LA DURÉE DE VIE DU LIEN (Rémi, 22/12/2026) : il reste ouvert après la remise,
 * pour que personne ne se déplace pour rien (« Déjà récupérée »), puis se
 * ferme — 2 h après la remise, et 12 h après la commande au plus tard.
 */
export const VALIDITE_MAX_MS = 12 * 60 * 60 * 1000;
export const APRES_REMISE_MS = 2 * 60 * 60 * 1000;

export function expireLe(passeeLe: Date, remiseLe: Date | null): Date {
  const max = passeeLe.getTime() + VALIDITE_MAX_MS;
  return new Date(remiseLe ? Math.min(max, remiseLe.getTime() + APRES_REMISE_MS) : max);
}

/** L'état d'une commande BreakEat, pour la page. */
export function etatBonDepuisCommande(status: string): EtatBon {
  switch (status) {
    case 'PREPARING':
      return 'preparation';
    case 'READY':
      return 'prete';
    case 'PICKED_UP':
    case 'COMPLETED':
      return 'remise';
    case 'CANCELLED':
      return 'annulee';
    default:
      // PAID, ACCEPTED, RECOVERED : reçue par la buvette, pas encore en préparation.
      return 'envoyee';
  }
}

/** L'état d'une commande Flaix (le mot du suivi), pour la page — la traduction du widget. */
export function etatBonDepuisFlaix(etat: string | null | undefined): EtatBon {
  switch (statutWidget(etat)) {
    case 'PREPARING':
      return 'preparation';
    case 'READY':
      return 'prete';
    case 'COLLECTED':
      return 'remise';
    case 'CANCELLED':
      return 'annulee';
    default:
      return 'envoyee';
  }
}

/** Les états où il n'y a plus rien à aller chercher : pas de nouveau lien. */
export const estTermine = (e: EtatBon): boolean => e === 'remise' || e === 'annulee';

/** Sans les lettres et chiffres qui se confondent (0/O, 1/l/I). */
const ALPHABET = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const LONGUEUR_CODE = 12;
/** La forme d'un code : tout le reste est refusé avant la base. */
export const FORME_CODE = new RegExp(`^[${ALPHABET}]{${LONGUEUR_CODE}}$`);

/** 12 caractères parmi 57 : ~70 bits, tirés par le générateur cryptographique. */
export function genererCode(): string {
  let code = '';
  for (let i = 0; i < LONGUEUR_CODE; i++) code += ALPHABET[randomInt(ALPHABET.length)];
  return code;
}

/** Les articles figés dans le bon, relus prudemment (colonne JSON). */
export function lireArticles(brut: unknown): ArticleBon[] {
  if (!Array.isArray(brut)) return [];
  return brut
    .filter((a): a is { nom: unknown; quantite: unknown } => !!a && typeof a === 'object')
    .map((a) => ({ nom: String(a.nom ?? '').trim(), quantite: Number(a.quantite) }))
    .filter((a) => a.nom !== '' && Number.isInteger(a.quantite) && a.quantite > 0);
}
