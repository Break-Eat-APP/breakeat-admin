/**
 * RECONNAÎTRE UNE IMAGE PAR SON CONTENU (30/11/2026, dépôt d'images).
 *
 * Ni l'extension ni le type annoncé par le navigateur ne prouvent rien : on
 * lit les premiers octets (la « signature ») et la taille écrite dans l'en-tête.
 * Sans bibliothèque d'images : `sharp` (libvips) a des failles connues et
 * ignorées dans ce dépôt (pnpm-workspace.yaml) — on ne lui donne donc jamais
 * un fichier venu de l'extérieur. Le recadrage et la compression se font dans
 * la console, AVANT l'envoi (et ôtent au passage les métadonnées, GPS compris).
 *
 * Fonction PURE, testée dans `lire-image.spec.ts`.
 */

export type FormatImage = 'jpeg' | 'png' | 'webp';

export interface ImageLue {
  format: FormatImage;
  type: 'image/jpeg' | 'image/png' | 'image/webp';
  extension: 'jpg' | 'png' | 'webp';
  largeur: number;
  hauteur: number;
}

const TYPES = {
  jpeg: { type: 'image/jpeg', extension: 'jpg' },
  png: { type: 'image/png', extension: 'png' },
  webp: { type: 'image/webp', extension: 'webp' },
} as const;

function image(format: FormatImage, largeur: number, hauteur: number): ImageLue | null {
  if (!(largeur > 0 && hauteur > 0)) return null;
  return { format, ...TYPES[format], largeur, hauteur };
}

/** PNG : signature de 8 octets, puis le bloc IHDR (largeur, hauteur sur 4 octets). */
function lirePng(b: Buffer): ImageLue | null {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (b.length < 24 || !signature.every((o, i) => b[i] === o)) return null;
  if (b.toString('latin1', 12, 16) !== 'IHDR') return null;
  return image('png', b.readUInt32BE(16), b.readUInt32BE(20));
}

/**
 * JPEG : FF D8, puis des segments ; la taille est dans le premier segment
 * « début de trame » (SOF0 à SOF15, sauf DHT C4, JPG C8 et DAC CC).
 */
function lireJpeg(b: Buffer): ImageLue | null {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) return null;
    const marqueur = b[i + 1];
    // Remplissage, ou marqueurs sans longueur.
    if (marqueur === 0xff) {
      i += 1;
      continue;
    }
    if (marqueur === 0xd8 || marqueur === 0x01 || (marqueur >= 0xd0 && marqueur <= 0xd7)) {
      i += 2;
      continue;
    }
    const longueur = b.readUInt16BE(i + 2);
    if (longueur < 2) return null;
    const estSof = marqueur >= 0xc0 && marqueur <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marqueur);
    if (estSof) return image('jpeg', b.readUInt16BE(i + 7), b.readUInt16BE(i + 5));
    i += 2 + longueur;
  }
  return null;
}

/** WebP : « RIFF » …. « WEBP », puis VP8 (avec perte), VP8L (sans perte) ou VP8X (étendu). */
function lireWebp(b: Buffer): ImageLue | null {
  if (b.length < 30 || b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WEBP') return null;
  const bloc = b.toString('latin1', 12, 16);
  if (bloc === 'VP8 ') {
    return image('webp', b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff);
  }
  if (bloc === 'VP8L') {
    if (b[20] !== 0x2f) return null;
    const bits = b.readUInt32LE(21);
    return image('webp', (bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1);
  }
  if (bloc === 'VP8X') {
    return image('webp', b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1);
  }
  return null;
}

/** L'image et sa taille, ou `null` si le contenu n'est pas un JPEG, PNG ou WebP lisible. */
export function lireImage(contenu: Buffer): ImageLue | null {
  return lirePng(contenu) ?? lireJpeg(contenu) ?? lireWebp(contenu);
}
