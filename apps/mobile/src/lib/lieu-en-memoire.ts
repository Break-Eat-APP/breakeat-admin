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

const fiches = new Map<string, { lieu: PublicVenue; a: number }>();
const enVol = new Map<string, Promise<PublicVenue>>();

/** La fiche gardée de ce lieu, si elle est assez récente pour être montrée. */
export function ficheGardee(id: string, maintenant = Date.now()): PublicVenue | null {
  const f = fiches.get(id);
  if (!f) return null;
  if (maintenant - f.a > DUREE_FICHE_MS) {
    fiches.delete(id);
    return null;
  }
  return f.lieu;
}

export function garderFiche(lieu: PublicVenue, maintenant = Date.now()): void {
  fiches.delete(lieu.id);
  fiches.set(lieu.id, { lieu, a: maintenant });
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
 * Lit la fiche (une seule requête en vol par lieu), la garde et télécharge
 * ses images. Rend la fiche ; une erreur remonte à qui attend.
 */
export function chargerFiche(
  id: string,
  pos: { lat: number; lng: number } | undefined,
  charger: Charger,
  precharger: Precharger,
): Promise<PublicVenue> {
  const deja = enVol.get(id);
  if (deja) return deja;
  const p = charger(id, pos)
    .then((lieu) => {
      garderFiche(lieu);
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
      enVol.delete(id);
    });
  enVol.set(id, p);
  return p;
}

/** Pour les tests. */
export function oublierLesFiches(): void {
  fiches.clear();
  enVol.clear();
}
