/**
 * PRÉPARER UNE IMAGE AVANT DE LA DÉPOSER (30/11/2026, dépôt d'images).
 *
 * Tout se fait dans le navigateur, avant l'envoi :
 *  - la PHOTO DU LIEU est recadrée en largeur, au format de la carte de l'app
 *    (16:10), réduite à 1600 px et compressée en JPEG ;
 *  - le LOGO DU CLUB n'est pas recadré (un écusson se montre entier), réduit
 *    à 512 px et gardé en PNG (sa transparence reste) ;
 *  - le PRODUIT d'un palier Rewards (06/12/2026) se traite comme un logo :
 *    entier, fond uni retiré, 512 px, PNG ;
 *  - la PHOTO D'UN JOUEUR VOLT CLUB (08/12/2026) est recadrée en hauteur, au
 *    format d'une carte à collectionner (3:4), réduite à 900 px, en JPEG.
 * Redessiner l'image ôte aussi ses métadonnées (appareil, position GPS).
 *
 * Les calculs sont PURS et testés (`preparer-image.spec.ts`) ; le dessin
 * (`preparerImage`) a besoin d'un vrai navigateur.
 */

export type UsageImage = 'photo-lieu' | 'logo-club' | 'produit-rewards' | 'joueur-volt';

/** Le format de la photo du lieu : la carte de l'app est en 256 × 168, soit ~16:10. */
export const RATIO_PHOTO = 16 / 10;
/** Une carte de joueur VOLT CLUB : en hauteur, 3:4. */
export const RATIO_JOUEUR = 3 / 4;
const COTE_MAX = { 'photo-lieu': 1600, 'logo-club': 512, 'produit-rewards': 512, 'joueur-volt': 900 } as const;

/** Les usages recadrés à un format fixe (curseur « Partie gardée »), en JPEG. */
export function estRecadree(usage: UsageImage): boolean {
  return usage === 'photo-lieu' || usage === 'joueur-volt';
}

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
  if (usage === 'photo-lieu') return cadrage(largeur, hauteur, RATIO_PHOTO, position);
  if (usage === 'joueur-volt') return cadrage(largeur, hauteur, RATIO_JOUEUR, position);
  return { x: 0, y: 0, largeur, hauteur };
}

/**
 * RETIRER LE FOND UNI D'UN LOGO (Rémi, 30/11/2026 : « que seulement le logo
 * apparaisse, rien autour »).
 *
 * Le fond, c'est la couleur du BORD de l'image (souvent du blanc). S'il est
 * uni — au moins 85 % du bord dans la tolérance — on l'efface en partant des
 * bords : seul ce qui TOUCHE le bord disparaît, le blanc À L'INTÉRIEUR de
 * l'écusson reste. Les pixels de lisière, à peine différents du fond,
 * deviennent semi-transparents (bord adouci). Un bord bariolé (une photo) ou
 * déjà transparent : on ne touche à rien.
 *
 * Travaille sur des pixels RVBA (`ImageData.data`) ; rend `true` si le fond
 * a été retiré.
 */
export function retirerLeFond(px: Uint8ClampedArray, largeur: number, hauteur: number, tolerance = 32): boolean {
  const n = largeur * hauteur;
  if (n === 0) return false;
  const bord: number[] = [];
  for (let x = 0; x < largeur; x += 1) bord.push(x, (hauteur - 1) * largeur + x);
  for (let y = 1; y < hauteur - 1; y += 1) bord.push(y * largeur, y * largeur + largeur - 1);

  const transparents = bord.filter((i) => px[i * 4 + 3] < 16).length;
  if (transparents > bord.length / 2) return false;

  // La couleur du fond : la plus fréquente du bord (par paliers de 16).
  const comptes = new Map<number, number>();
  for (const i of bord) {
    const k = ((px[i * 4] >> 4) << 8) | ((px[i * 4 + 1] >> 4) << 4) | (px[i * 4 + 2] >> 4);
    comptes.set(k, (comptes.get(k) ?? 0) + 1);
  }
  let cle = 0;
  let max = -1;
  for (const [k, c] of comptes) if (c > max) [cle, max] = [k, c];
  const ref = bord.find(
    (i) => ((px[i * 4] >> 4) << 8 | (px[i * 4 + 1] >> 4) << 4 | (px[i * 4 + 2] >> 4)) === cle,
  ) as number;
  const [r0, g0, b0] = [px[ref * 4], px[ref * 4 + 1], px[ref * 4 + 2]];
  const ecart = (i: number) =>
    Math.max(Math.abs(px[i * 4] - r0), Math.abs(px[i * 4 + 1] - g0), Math.abs(px[i * 4 + 2] - b0));

  if (bord.filter((i) => ecart(i) <= tolerance).length < bord.length * 0.85) return false;

  // Remplissage depuis le bord : seul le fond relié au bord part.
  const vu = new Uint8Array(n);
  const pile: number[] = [];
  for (const i of bord) {
    if (!vu[i] && ecart(i) <= tolerance) {
      vu[i] = 1;
      pile.push(i);
    }
  }
  while (pile.length > 0) {
    const i = pile.pop() as number;
    const e = ecart(i);
    // Fond franc : effacé ; lisière : adoucie, et on ne va pas plus loin.
    if (e <= tolerance / 2) px[i * 4 + 3] = 0;
    else {
      px[i * 4 + 3] = Math.min(px[i * 4 + 3], Math.round((255 * (e - tolerance / 2)) / (tolerance / 2)));
      continue;
    }
    const x = i % largeur;
    const voisins = [x > 0 ? i - 1 : -1, x < largeur - 1 ? i + 1 : -1, i - largeur, i + largeur];
    for (const v of voisins) {
      if (v >= 0 && v < n && !vu[v] && ecart(v) <= tolerance) {
        vu[v] = 1;
        pile.push(v);
      }
    }
  }
  return true;
}

/** Le plus petit rectangle qui contient tout ce qui n'est pas transparent, ou `null` (image vide). */
export function cadreUtile(px: Uint8ClampedArray, largeur: number, hauteur: number, seuil = 12): Rectangle | null {
  let x0 = largeur;
  let y0 = hauteur;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < hauteur; y += 1) {
    for (let x = 0; x < largeur; x += 1) {
      if (px[(y * largeur + x) * 4 + 3] > seuil) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  return x1 < 0 ? null : { x: x0, y: y0, largeur: x1 - x0 + 1, hauteur: y1 - y0 + 1 };
}

export interface ImagePreparee {
  blob: Blob;
  nom: string;
  largeur: number;
  hauteur: number;
}

/**
 * Dessine, recadre, réduit et compresse. Lève une erreur lisible si le fichier
 * ne se lit pas. `sansFond` (logo seulement) : retire le fond uni et rogne les
 * marges vides — il ne reste que le logo.
 */
export async function preparerImage(
  fichier: File,
  usage: UsageImage,
  position = 0.5,
  options: { sansFond?: boolean } = {},
): Promise<ImagePreparee & { fondRetire: boolean }> {
  let source: ImageBitmap;
  try {
    // `from-image` : une photo de téléphone tournée par ses métadonnées
    // reste dans le bon sens.
    source = await createImageBitmap(fichier, { imageOrientation: 'from-image' });
  } catch {
    throw new Error('Ce fichier ne se lit pas comme une image (JPEG, PNG ou WebP).');
  }
  try {
    let image: CanvasImageSource = source;
    let zone = zoneGardee(usage, source.width, source.height, position);
    let fondRetire = false;

    if (!estRecadree(usage) && options.sansFond) {
      // Travail à 1 024 px au plus : assez pour un bord net, sans geler l'onglet.
      const travail = tailleDeSortie(source.width, source.height, 1024);
      const t = document.createElement('canvas');
      t.width = travail.largeur;
      t.height = travail.hauteur;
      const c = t.getContext('2d', { willReadFrequently: true });
      if (c) {
        c.drawImage(source, 0, 0, travail.largeur, travail.hauteur);
        const pixels = c.getImageData(0, 0, travail.largeur, travail.hauteur);
        fondRetire = retirerLeFond(pixels.data, travail.largeur, travail.hauteur);
        c.putImageData(pixels, 0, 0);
        const utile = cadreUtile(pixels.data, travail.largeur, travail.hauteur);
        // Tout effacé (logo de la couleur de son fond, ou PNG vide) : on le dit,
        // plutôt que de déposer une image vide (audit Codex du 01/12/2026).
        if (!utile) throw new Error('Il ne reste rien du logo une fois le fond retiré : décoche « Retirer le fond ».');
        image = t;
        zone = utile ?? { x: 0, y: 0, largeur: travail.largeur, hauteur: travail.hauteur };
      }
    }

    const sortie = tailleDeSortie(zone.largeur, zone.hauteur, COTE_MAX[usage]);
    const toile = document.createElement('canvas');
    toile.width = sortie.largeur;
    toile.height = sortie.hauteur;
    const ctx = toile.getContext('2d');
    if (!ctx) throw new Error('Le navigateur ne sait pas dessiner l’image.');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, zone.x, zone.y, zone.largeur, zone.hauteur, 0, 0, sortie.largeur, sortie.hauteur);
    const type = estRecadree(usage) ? 'image/jpeg' : 'image/png';
    const blob = await new Promise<Blob | null>((ok) => toile.toBlob(ok, type, 0.85));
    if (!blob) throw new Error('L’image n’a pas pu être préparée.');
    const nom =
      usage === 'photo-lieu'
        ? 'photo.jpg'
        : usage === 'joueur-volt'
          ? 'joueur.jpg'
          : usage === 'produit-rewards'
            ? 'produit.png'
            : 'logo.png';
    return { blob, nom, ...sortie, fondRetire };
  } finally {
    source.close();
  }
}
