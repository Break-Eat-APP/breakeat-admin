import { crc32, lireImage } from './lire-image';

/** Un bloc PNG : longueur, type, données, CRC. */
function bloc(type: string, donnees: Buffer): Buffer {
  const t = Buffer.from(type, 'latin1');
  const longueur = Buffer.alloc(4);
  longueur.writeUInt32BE(donnees.length, 0);
  const corps = Buffer.concat([t, donnees]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(corps), 0);
  return Buffer.concat([longueur, corps, crc]);
}

/** Un PNG bien formé : signature, IHDR, un IDAT, IEND. */
function png(l: number, h: number): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(l, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloc('IHDR', ihdr),
    bloc('IDAT', Buffer.from([0x78, 0x9c, 0x63, 0x00, 0x00, 0x00, 0x01, 0x00, 0x01])),
    bloc('IEND', Buffer.alloc(0)),
  ]);
}

/** Un JPEG bien formé : SOI, APP0, SOF (3 composantes), SOS, données, EOI. */
function jpeg(l: number, h: number, sof = 0xc0): Buffer {
  const app0 = Buffer.from([0xff, 0xe0, 0x00, 0x10, ...Buffer.from('JFIF\0'), 1, 1, 0, 0, 1, 0, 1, 0, 0]);
  const trame = Buffer.alloc(19);
  trame[0] = 0xff;
  trame[1] = sof;
  trame.writeUInt16BE(17, 2);
  trame[4] = 8;
  trame.writeUInt16BE(h, 5);
  trame.writeUInt16BE(l, 7);
  trame[9] = 3;
  const sos = Buffer.from([0xff, 0xda, 0x00, 0x0c, 3, 1, 0, 2, 0x11, 3, 0x11, 0, 0x3f, 0]);
  return Buffer.concat([Buffer.from([0xff, 0xd8]), app0, trame, sos, Buffer.from([0x12, 0x34, 0x56]), Buffer.from([0xff, 0xd9])]);
}

/** Un WebP étendu (VP8X) dont la taille RIFF est juste. */
function webpX(l: number, h: number): Buffer {
  const b = Buffer.alloc(30);
  b.write('RIFF', 0, 'latin1');
  b.writeUInt32LE(b.length - 8, 4);
  b.write('WEBP', 8, 'latin1');
  b.write('VP8X', 12, 'latin1');
  b.writeUInt32LE(10, 16);
  b.writeUIntLE(l - 1, 24, 3);
  b.writeUIntLE(h - 1, 27, 3);
  return b;
}

describe('reconnaître une image par son contenu (30/11/2026)', () => {
  it('lit un PNG bien formé et sa taille', () => {
    expect(lireImage(png(512, 512))).toEqual({ format: 'png', type: 'image/png', extension: 'png', largeur: 512, hauteur: 512 });
  });

  it('lit un JPEG bien formé (SOF0 et progressif SOF2) et sa taille', () => {
    expect(lireImage(jpeg(1600, 1000))).toMatchObject({ format: 'jpeg', extension: 'jpg', largeur: 1600, hauteur: 1000 });
    expect(lireImage(jpeg(1600, 1000, 0xc2))).toMatchObject({ largeur: 1600, hauteur: 1000 });
  });

  it('lit un WebP étendu et sa taille', () => {
    expect(lireImage(webpX(1200, 750))).toMatchObject({ format: 'webp', type: 'image/webp', largeur: 1200, hauteur: 750 });
  });

  it('refuse ce qui n’est pas une image, quel que soit le nom du fichier', () => {
    expect(lireImage(Buffer.from('%PDF-1.7 un contrat'))).toBeNull();
    expect(lireImage(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>'))).toBeNull();
    expect(lireImage(Buffer.from('GIF89a......'))).toBeNull();
    expect(lireImage(Buffer.alloc(0))).toBeNull();
  });

  describe('les fichiers malformés (audit Codex du 01/12/2026)', () => {
    it('refuse le faux JPEG de 12 octets de l’audit', () => {
      // FF D8 FF C0, longueur 2, puis 512 × 512 là où le lecteur les cherchait.
      const faux = Buffer.from([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x02, 0x08, 0x02, 0x00, 0x02, 0x00, 0x03]);
      expect(lireImage(faux)).toBeNull();
    });

    it('refuse un JPEG sans marque de fin, sans données, ou à la trame tronquée', () => {
      const bon = jpeg(800, 500);
      expect(lireImage(bon.subarray(0, bon.length - 2))).toBeNull();
      const sansDonnees = Buffer.concat([bon.subarray(0, bon.length - 5), Buffer.from([0xff, 0xd9])]);
      expect(lireImage(sansDonnees)).toBeNull();
      const trameCourte = Buffer.from(bon);
      trameCourte.writeUInt16BE(6, 22); // longueur de la trame : 6 au lieu de 17
      expect(lireImage(trameCourte)).toBeNull();
    });

    it('refuse un JPEG dont un segment dépasse le fichier', () => {
      const b = Buffer.from(jpeg(800, 500));
      b.writeUInt16BE(0xfff0, 4); // APP0 déclare 65 520 octets
      expect(lireImage(b)).toBeNull();
    });

    it('refuse un PNG tronqué, au CRC faux, sans IDAT ou sans IEND final', () => {
      const bon = png(512, 512);
      expect(lireImage(bon.subarray(0, bon.length - 6))).toBeNull();
      const crcFaux = Buffer.from(bon);
      crcFaux[29] ^= 0xff;
      expect(lireImage(crcFaux)).toBeNull();
      expect(lireImage(Buffer.concat([bon, Buffer.from('reste')]))).toBeNull();
      const ihdr = Buffer.alloc(13);
      ihdr.writeUInt32BE(512, 0);
      ihdr.writeUInt32BE(512, 4);
      const sansIdat = Buffer.concat([bon.subarray(0, 8), bloc('IHDR', ihdr), bloc('IEND', Buffer.alloc(0))]);
      expect(lireImage(sansIdat)).toBeNull();
    });

    it('refuse un WebP dont la taille RIFF ment', () => {
      const b = webpX(1200, 750);
      b.writeUInt32LE(5000, 4);
      expect(lireImage(b)).toBeNull();
    });

    it('refuse un JPEG au balayage (SOS) vide — 2e passe de l’audit', () => {
      // Trame plausible, SOS de longueur 2, un octet, fin : 22 octets.
      const trame = Buffer.from([0xff, 0xc0, 0x00, 0x0b, 8, 0x02, 0x00, 0x02, 0x00, 1, 1, 0x11, 0]);
      const faux = Buffer.concat([Buffer.from([0xff, 0xd8]), trame, Buffer.from([0xff, 0xda, 0x00, 0x02, 0x55, 0xff, 0xd9])]);
      expect(lireImage(faux)).toBeNull();
    });

    it('refuse un WebP dont le bloc VP8 est vide, dimensions posées après lui — 2e passe de l’audit', () => {
      const b = Buffer.alloc(30);
      b.write('RIFF', 0, 'latin1');
      b.writeUInt32LE(22, 4);
      b.write('WEBP', 8, 'latin1');
      b.write('VP8 ', 12, 'latin1');
      b.writeUInt32LE(0, 16);
      b.set([0x9d, 0x01, 0x2a], 23);
      b.writeUInt16LE(512, 26);
      b.writeUInt16LE(512, 28);
      expect(lireImage(b)).toBeNull();
    });

    it('refuse une taille nulle', () => {
      expect(lireImage(png(0, 512))).toBeNull();
    });
  });
});
