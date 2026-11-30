/**
 * PRÉPARER UNE IMAGE AVANT DE LA DÉPOSER (30/11/2026, dépôt d'images).
 *
 * Tout se fait dans le navigateur, avant l'envoi :
 *  - la PHOTO DU LIEU est recadrée en largeur, au format de la carte de l'app
 *    (16:10), réduite à 1600 px et compressée en JPEG ;
 *  - le LOGO DU CLUB n'est pas recadré (un écusson se montre entier), réduit
 *    à 512 px et gardé en PNG (sa transparence reste).
 * Redessiner l'image ôte aussi ses métadonnées (appareil, position GPS).
 *
 * Les calculs sont PURS et testés (`preparer-image.spec.ts`) ; le dessin
 * (`preparerImage`) a besoin d'un vrai navigateur.
 */

export type UsageImage = 'photo-lieu' | 'logo-club';

/** Le format de la photo du lieu : la carte de l'app est en 256 × 168, soit ~16:10. */
export const RATIO_PHOTO = 16 / 10;
const COTE_MAX = { 'photo-lieu': 1600, 'logo-club': 512 } as const;

export interface Rectangle {
  x: number;
  y: number;
  largeur: number;
  hauteur: number;
}

/**
 * La partie de l'image gardée pour un format donné. `position` (0 à 1) dit
 * où glisser la fenêtre le long du côté rogné : 0 = en haut (ou à gauche),
 * 0,5 = au centre, 1 = en bas (ou à droite).
 */
export function cadrage(largeur: number, hauteur: number, ratio: number, position = 0.5): Rectangle {
  const p = Math.min(1, Math.max(0, position));
  if (largeur / hauteur > ratio) {
    const l = Math.round(hauteur * ratio);
    return { x: Math.round((largeur - l) * p), y: 0, largeur: l, hauteur };
  }
  const h = Math.round(largeur / ratio);
  return { x: 0, y: Math.round((hauteur - h) * p), largeur, hauteur: h };
}

/** La taille de sortie : le plus grand côté ramené à `max`, jamais agrandi. */
export function tailleDeSortie(largeur: number, hauteur: number, max: number): { largeur: number; hauteur: number } {
  const echelle = Math.min(1, max / Math.max(largeur, hauteur));
  return { largeur: Math.max(1, Math.round(largeur * echelle)), hauteur: Math.max(1, Math.round(hauteur * echelle)) };
}

/** Ce qui sera gardé d'une image de cette taille, pour cet usage. */
export function zoneGardee(usage: UsageImage, largeur: number, hauteur: number, position = 0.5): Rectangle {
  return usage === 'photo-lieu'
    ? cadrage(largeur, hauteur, RATIO_PHOTO, position)
    : { x: 0, y: 0, largeur, hauteur };
}

export interface ImagePreparee {
  blob: Blob;
  nom: string;
  largeur: number;
  hauteur: number;
}

/** Dessine, recadre, réduit et compresse. Lève une erreur lisible si le fichier ne se lit pas. */
export async function preparerImage(fichier: File, usage: UsageImage, position = 0.5): Promise<ImagePreparee> {
  let source: ImageBitmap;
  try {
    // `from-image` : une photo de téléphone tournée par ses métadonnées
    // reste dans le bon sens.
    source = await createImageBitmap(fichier, { imageOrientation: 'from-image' });
  } catch {
    throw new Error('Ce fichier ne se lit pas comme une image (JPEG, PNG ou WebP).');
  }
  try {
    const zone = zoneGardee(usage, source.width, source.height, position);
    const sortie = tailleDeSortie(zone.largeur, zone.hauteur, COTE_MAX[usage]);
    const toile = document.createElement('canvas');
    toile.width = sortie.largeur;
    toile.height = sortie.hauteur;
    const ctx = toile.getContext('2d');
    if (!ctx) throw new Error('Le navigateur ne sait pas dessiner l’image.');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, zone.x, zone.y, zone.largeur, zone.hauteur, 0, 0, sortie.largeur, sortie.hauteur);
    const type = usage === 'photo-lieu' ? 'image/jpeg' : 'image/png';
    const blob = await new Promise<Blob | null>((ok) => toile.toBlob(ok, type, 0.85));
    if (!blob) throw new Error('L’image n’a pas pu être préparée.');
    return { blob, nom: usage === 'photo-lieu' ? 'photo.jpg' : 'logo.png', ...sortie };
  } finally {
    source.close();
  }
}
