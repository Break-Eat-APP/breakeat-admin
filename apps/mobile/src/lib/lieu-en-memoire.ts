import type { PublicVenue } from '@lib/api/mobile-api';

/**
 * LA FICHE D'UN LIEU, GARDÉE ET PRÉPARÉE AVANT QU'ON LA TOUCHE (01/12/2026).
 *
 * Depuis que la liste de l'accueil ne porte plus le calendrier (1.7.111), la
 * saison et ses blasons arrivent par une requête lancée AU TOUCHER du lieu —
 * puis chaque blason se télécharge à son tour. Rémi l'a vu : « ce n'est pas
 * direct lorsque j'appuie sur le lieu ».
 *
 * Trois remèdes, sans rien remettre dans la liste partagée :
 *
 *  · la fiche se GARDE en mémoire : revenir sur un lieu l'affiche aussitôt,
 *    puis la relit (l'écran se rafraîchit à chaque retour, comme avant) ;
 *  · elle se PRÉPARE dès que le doigt se pose (et, après le démarrage, pour le
 *    lieu le plus proche — celui du stade) : la requête part avant la
 *    navigation, et une seule requête par lieu est en vol à la fois ;
 *  · ses IMAGES (photo, blasons, affiches) se téléchargent avec la fiche, pour
 *    qu'elles soient déjà là quand l'écran les demande.
 *
 * La commande n'en dépend pas : le bouton « Commander » demande toujours sa
 * destination au serveur, au moment de commander.
 */

/** Au-delà, une fiche gardée n'est plus montrée sans la relire d'abord. */
export const DUREE_FICHE_MS = 10 * 60_000;
/** Quelques lieux suffisent : on en consulte rarement plus. */
export const FICHES_MAX = 20;

type Charger = (id: string, pos?: { lat: number; lng: number }) => Promise<PublicVenue>;
type Precharger = (uri: string) => unknown;
/** L'identifiant du compte connecté, `null` sans compte. */
export type Compte = string | null;

/**
 * CLOISONNÉ PAR COMPTE (audit Codex du 01/12/2026) : une fiche dépend des
 * événements PRIVÉS que le compte peut voir (ses groupes). Gardée sous la clé
 * « compte | lieu », elle n'est jamais montrée à un autre compte, et tout est
 * vidé à la déconnexion (`oublierLesFiches`, appelé par `clearAuth`).
 */
const cle = (compte: Compte, id: string) => `${compte ?? '-'}|${id}`;
const fiches = new Map<string, { lieu: PublicVenue; a: number }>();
const enVol = new Map<string, Promise<PublicVenue>>();
/** Change à chaque déconnexion : une lecture partie avant ne garde rien après. */
let generation = 0;

/** La fiche gardée de ce lieu POUR CE COMPTE, si elle est assez récente. */
export function ficheGardee(id: string, compte: Compte, maintenant = Date.now()): PublicVenue | null {
  const k = cle(compte, id);
  const f = fiches.get(k);
  if (!f) return null;
  if (maintenant - f.a > DUREE_FICHE_MS) {
    fiches.delete(k);
    return null;
  }
  return f.lieu;
}

export function garderFiche(lieu: PublicVenue, compte: Compte, maintenant = Date.now()): void {
  const k = cle(compte, lieu.id);
  fiches.delete(k);
  fiches.set(k, { lieu, a: maintenant });
  while (fiches.size > FICHES_MAX) {
    const plusAncienne = fiches.keys().next().value;
    if (plusAncienne === undefined) break;
    fiches.delete(plusAncienne);
  }
}

/** Les prochains matchs dont on prépare le blason — la première vue du calendrier. */
export const MATCHS_PRECHARGES = 8;

/**
 * Les images de la PREMIÈRE VUE de l'écran du lieu : photo, logo, blasons des
 * prochains matchs et affiche du premier (audit Codex du 01/12/2026). Pas
 * toute la saison : sur le réseau d'un stade, chaque téléphone n'a pas à
 * télécharger trente blasons qu'il ne verra pas — ceux-là se chargent quand
 * l'écran les montre.
 */
export function imagesDeLaFiche(lieu: PublicVenue): string[] {
  const urls = [lieu.photoUrl, lieu.imageUrl];
  const aVenir = (lieu.saison ?? []).filter((e) => !e.passe).slice(0, MATCHS_PRECHARGES);
  if (aVenir[0]) urls.push(aVenir[0].posterUrl);
  for (const e of aVenir) urls.push(e.opponentLogoUrl);
  return [...new Set(urls.filter((u): u is string => typeof u === 'string' && u.length > 0))];
}

/**
 * Lit la fiche (une seule requête en vol par lieu et par compte), la garde et
 * télécharge ses images. Rend la fiche ; une erreur remonte à qui attend.
 */
export function chargerFiche(
  id: string,
  pos: { lat: number; lng: number } | undefined,
  compte: Compte,
  charger: Charger,
  precharger: Precharger,
): Promise<PublicVenue> {
  const k = cle(compte, id);
  const deja = enVol.get(k);
  if (deja) return deja;
  const partieA = generation;
  const p = charger(id, pos)
    .then((lieu) => {
      // Déconnecté entre-temps : la fiche n'est ni gardée ni préparée.
      if (partieA !== generation) return lieu;
      garderFiche(lieu, compte);
      for (const uri of imagesDeLaFiche(lieu)) {
        try {
          const r = precharger(uri);
          if (r && typeof (r as Promise<unknown>).catch === 'function') {
            (r as Promise<unknown>).catch(() => undefined);
          }
        } catch {
          // Une image qui ne vient pas n'empêche rien : l'écran la redemandera.
        }
      }
      return lieu;
    })
    .finally(() => {
      if (enVol.get(k) === p) enVol.delete(k);
    });
  enVol.set(k, p);
  return p;
}

/** Tout oublier : à la DÉCONNEXION (`clearAuth`), et pour les tests. */
export function oublierLesFiches(): void {
  generation += 1;
  fiches.clear();
  enVol.clear();
}
