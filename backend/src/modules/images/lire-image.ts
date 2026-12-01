/**
 * RECONNAÎTRE UNE IMAGE PAR SON CONTENU (30/11/2026, dépôt d'images).
 *
 * Ni l'extension ni le type annoncé par le navigateur ne prouvent rien : on
 * lit le fichier lui-même. Sans bibliothèque d'images : `sharp` (libvips) a
 * des failles connues et ignorées dans ce dépôt (pnpm-workspace.yaml) — on ne
 * lui donne donc jamais un fichier venu de l'extérieur. Le recadrage et la
 * compression se font dans la console, AVANT l'envoi.
 *
 * LA STRUCTURE ENTIÈRE, PAS SEULEMENT L'EN-TÊTE (audit Codex du 01/12/2026) :
 * un faux JPEG de 12 octets, signature et taille posées à la main, était
 * accepté. Désormais :
 *  - PNG : chaque bloc dans les bornes, son CRC juste, IHDR en premier, au
 *    moins un IDAT, IEND exactement à la fin ;
 *  - JPEG : chaque segment dans les bornes jusqu'au début des données (SOS),
 *    une trame (SOF) complète avant, des données après, et la marque de fin
 *    (FF D9) en dernier ;
 *  - WebP : la taille RIFF égale à celle du fichier, le bloc d'image dans
 *    les bornes et sa signature juste.
 * Ce n'est pas un décodage complet : une image vérifiée ici est servie telle
 * quelle aux téléphones, qui la décodent ; le serveur ne l'ouvre jamais.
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

/** CRC-32 (celui de PNG), table calculée une fois. */
const TABLE_CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
export function crc32(b: Buffer, debut = 0, fin = b.length): number {
  let c = 0xffffffff;
  for (let i = debut; i < fin; i += 1) c = TABLE_CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const SIGNATURE_PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function lirePng(b: Buffer): ImageLue | null {
  if (b.length < 8 || !SIGNATURE_PNG.every((o, i) => b[i] === o)) return null;
  let i = 8;
  let dimensions: { l: number; h: number } | null = null;
  let donnees = false;
  while (i + 12 <= b.length) {
    const longueur = b.readUInt32BE(i);
    const type = b.toString('latin1', i + 4, i + 8);
    const fin = i + 8 + longueur;
    if (fin + 4 > b.length) return null;
    if (crc32(b, i + 4, fin) !== b.readUInt32BE(fin)) return null;
    if (i === 8) {
      if (type !== 'IHDR' || longueur !== 13) return null;
      dimensions = { l: b.readUInt32BE(i + 8), h: b.readUInt32BE(i + 12) };
    }
    if (type === 'IDAT' && longueur > 0) donnees = true;
    if (type === 'IEND') {
      return fin + 4 === b.length && donnees && dimensions ? image('png', dimensions.l, dimensions.h) : null;
    }
    i = fin + 4;
  }
  return null;
}

/** Marqueurs sans longueur : remplissage, SOI, TEM, RST0-7. */
const SANS_LONGUEUR = (m: number) => m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7);

function lireJpeg(b: Buffer): ImageLue | null {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return null;
  // La fin d'image, en dernier.
  if (b[b.length - 2] !== 0xff || b[b.length - 1] !== 0xd9) return null;
  let i = 2;
  let dimensions: { l: number; h: number } | null = null;
  let composantesTrame = 0;
  while (i + 4 <= b.length) {
    if (b[i] !== 0xff) return null;
    const marqueur = b[i + 1];
    if (marqueur === 0xff) {
      i += 1;
      continue;
    }
    if (SANS_LONGUEUR(marqueur)) {
      i += 2;
      continue;
    }
    const longueur = b.readUInt16BE(i + 2);
    const fin = i + 2 + longueur;
    if (longueur < 2 || fin > b.length) return null;
    const estSof = marqueur >= 0xc0 && marqueur <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marqueur);
    if (estSof) {
      // Précision, hauteur, largeur, nombre de composantes, puis 3 octets
      // par composante : 8 + 3 n.
      if (longueur < 11) return null;
      const composantes = b[i + 9];
      if (composantes < 1 || longueur !== 8 + 3 * composantes) return null;
      dimensions = { l: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
      composantesTrame = composantes;
    }
    if (marqueur === 0xda) {
      // Début des données : il faut une trame avant, et des données après.
      if (!dimensions || fin >= b.length - 2) return null;
      // L'EN-TÊTE DU BALAYAGE (audit Codex du 01/12/2026, 2e passe) : un SOS de
      // longueur 2 passait. Il faut 6 + 2 n octets, 1 à 4 composantes, pas plus
      // que la trame n'en déclare, et une fin de sélection spectrale (Se) ≤ 63.
      const n = b[i + 4];
      if (n < 1 || n > 4 || n > composantesTrame || longueur !== 6 + 2 * n) return null;
      if (b[i + 5 + 2 * n + 1] > 63) return null;
      return image('jpeg', dimensions.l, dimensions.h);
    }
    i = fin;
  }
  return null;
}

function lireWebp(b: Buffer): ImageLue | null {
  if (b.length < 30 || b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WEBP') return null;
  const tailleRiff = b.readUInt32LE(4);
  if (tailleRiff + 8 !== b.length || tailleRiff % 2 !== 0) return null;
  const bloc = b.toString('latin1', 12, 16);
  const taille = b.readUInt32LE(16);
  if (20 + taille > b.length) return null;
  // CHAQUE BLOC CONTIENT CE QU'ON Y LIT (audit Codex du 01/12/2026, 2e passe) :
  // un VP8 de taille nulle, signature et dimensions posées APRÈS lui, passait.
  const minimum: Record<string, number> = { 'VP8 ': 10, VP8L: 5, VP8X: 10 };
  if (minimum[bloc] === undefined || taille < minimum[bloc]) return null;
  if (bloc === 'VP8 ') {
    // Le code de début d'une image clé : 9D 01 2A.
    if (b[23] !== 0x9d || b[24] !== 0x01 || b[25] !== 0x2a) return null;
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

/** L'image et sa taille, ou `null` si le contenu n'est pas un JPEG, PNG ou WebP bien formé. */
export function lireImage(contenu: Buffer): ImageLue | null {
  return lirePng(contenu) ?? lireJpeg(contenu) ?? lireWebp(contenu);
}
