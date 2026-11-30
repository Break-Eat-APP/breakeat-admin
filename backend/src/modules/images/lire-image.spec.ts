import { lireImage } from './lire-image';

/** Un en-tête PNG minimal : signature, puis le bloc IHDR. */
function png(l: number, h: number): Buffer {
  const b = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b, 0);
  b.writeUInt32BE(13, 8);
  b.write('IHDR', 12, 'latin1');
  b.writeUInt32BE(l, 16);
  b.writeUInt32BE(h, 20);
  return b;
}

/** Un JPEG minimal : SOI, un segment APP0 (JFIF), puis SOF0 avec la taille. */
function jpeg(l: number, h: number, sof = 0xc0): Buffer {
  const app0 = Buffer.from([0xff, 0xe0, 0x00, 0x10, ...Buffer.from('JFIF\0'), 1, 1, 0, 0, 1, 0, 1, 0, 0]);
  const sofSeg = Buffer.alloc(19);
  sofSeg[0] = 0xff;
  sofSeg[1] = sof;
  sofSeg.writeUInt16BE(17, 2);
  sofSeg[4] = 8;
  sofSeg.writeUInt16BE(h, 5);
  sofSeg.writeUInt16BE(l, 7);
  return Buffer.concat([Buffer.from([0xff, 0xd8]), app0, sofSeg]);
}

/** Un WebP étendu (VP8X) minimal. */
function webpX(l: number, h: number): Buffer {
  const b = Buffer.alloc(40);
  b.write('RIFF', 0, 'latin1');
  b.writeUInt32LE(32, 4);
  b.write('WEBP', 8, 'latin1');
  b.write('VP8X', 12, 'latin1');
  b.writeUInt32LE(10, 16);
  b.writeUIntLE(l - 1, 24, 3);
  b.writeUIntLE(h - 1, 27, 3);
  return b;
}

describe('reconnaître une image par son contenu (30/11/2026)', () => {
  it('lit un PNG et sa taille', () => {
    expect(lireImage(png(512, 512))).toEqual({ format: 'png', type: 'image/png', extension: 'png', largeur: 512, hauteur: 512 });
  });

  it('lit un JPEG (SOF0 et progressif SOF2) et sa taille', () => {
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

  it('refuse un en-tête tronqué ou une taille nulle', () => {
    expect(lireImage(png(512, 512).subarray(0, 20))).toBeNull();
    expect(lireImage(png(0, 512))).toBeNull();
    expect(lireImage(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]))).toBeNull();
  });
});
