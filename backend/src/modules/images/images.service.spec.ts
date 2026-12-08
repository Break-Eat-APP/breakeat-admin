import { ForbiddenException } from '@nestjs/common';
import { ImagesService, type DepotFichiers } from './images.service';
import { adressePublique, creerDepotS3 } from './depot-s3';
import { crc32 } from './lire-image';

const ORG = '11111111-1111-4111-8111-111111111111';

/** Un PNG bien formé (signature, IHDR, IDAT, IEND, CRC justes). */
function bloc(type: string, donnees: Buffer): Buffer {
  const corps = Buffer.concat([Buffer.from(type, 'latin1'), donnees]);
  const longueur = Buffer.alloc(4);
  longueur.writeUInt32BE(donnees.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(corps), 0);
  return Buffer.concat([longueur, corps, crc]);
}
function png(l: number, h: number): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(l, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloc('IHDR', ihdr),
    bloc('IDAT', Buffer.from([0x78, 0x9c, 0x63, 0, 0, 0, 1, 0, 1])),
    bloc('IEND', Buffer.alloc(0)),
  ]);
}
const fichier = (buffer: Buffer) => ({ buffer, size: buffer.length, mimetype: 'image/png' });

/** Un membre du club avec le rôle donné (ou personne). */
function prisma(role: 'ORG_ADMIN' | 'STAFF' | null, global = 'CUSTOMER') {
  return {
    user: { findUnique: jest.fn().mockResolvedValue({ globalRole: global }) },
    organizationMember: { findUnique: jest.fn().mockResolvedValue(role ? { orgRole: role } : null) },
  } as never;
}

describe('le dépôt d’images (30/11/2026)', () => {
  let envoyes: { cle: string; type: string; taille: number }[];
  let depot: DepotFichiers;
  beforeEach(() => {
    envoyes = [];
    depot = {
      envoyer: async (cle, contenu, type) => {
        envoyes.push({ cle, type, taille: contenu.length });
      },
    };
  });
  const service = (role: 'ORG_ADMIN' | 'STAFF' | null = 'ORG_ADMIN', global?: string) =>
    new ImagesService(prisma(role, global), depot, 'https://images.exemple.test');

  it('range un logo et rend son adresse publique, nommée par son contenu', async () => {
    const r = await service().deposer(ORG, 'u1', 'logo-club', fichier(png(512, 512)));
    expect(r.url).toMatch(new RegExp(`^https://images\\.exemple\\.test/organisations/${ORG}/logo-club/[0-9a-f]{32}\\.png$`));
    expect(r).toMatchObject({ largeur: 512, hauteur: 512 });
    expect(envoyes).toEqual([{ cle: r.url.replace('https://images.exemple.test/', ''), type: 'image/png', taille: png(512, 512).length }]);
    // La même image : la même adresse.
    const encore = await service().deposer(ORG, 'u1', 'logo-club', fichier(png(512, 512)));
    expect(encore.url).toBe(r.url);
  });

  it('un logo-mot rogné au plus près (3 fois plus large que haut) passe', async () => {
    await expect(service().deposer(ORG, 'u1', 'logo-club', fichier(png(480, 160)))).resolves.toMatchObject({ largeur: 480 });
  });

  it('les plafonds suivent la console : 2 000 px pour une photo, 1 024 pour un logo', async () => {
    await expect(service().deposer(ORG, 'u1', 'photo-lieu', fichier(png(2400, 1500)))).rejects.toThrow(/trop grande/);
    await expect(service().deposer(ORG, 'u1', 'logo-club', fichier(png(1500, 1500)))).rejects.toThrow(/trop grande/);
    expect(envoyes).toEqual([]);
  });

  it('la photo du lieu doit être en largeur', async () => {
    await expect(service().deposer(ORG, 'u1', 'photo-lieu', fichier(png(1000, 1000)))).rejects.toThrow(/en largeur/);
    await expect(service().deposer(ORG, 'u1', 'photo-lieu', fichier(png(1600, 1000)))).resolves.toMatchObject({ largeur: 1600 });
    expect(envoyes).toHaveLength(1);
  });

  it('la photo d’une carte de joueur VOLT CLUB doit être en hauteur (08/12/2026)', async () => {
    await expect(service().deposer(ORG, 'u1', 'joueur-volt', fichier(png(800, 600)))).rejects.toThrow(/en hauteur/);
    await expect(service().deposer(ORG, 'u1', 'joueur-volt', fichier(png(675, 900)))).resolves.toMatchObject({ largeur: 675 });
    expect(envoyes).toHaveLength(1);
  });

  it('refuse ce qui n’est pas une image, une image trop petite ou un usage inconnu', async () => {
    await expect(service().deposer(ORG, 'u1', 'logo-club', fichier(Buffer.from('%PDF-1.7')))).rejects.toThrow(/pas une image/);
    await expect(service().deposer(ORG, 'u1', 'logo-club', fichier(png(16, 16)))).rejects.toThrow(/trop petite/);
    await expect(service().deposer(ORG, 'u1', 'logo-club', fichier(png(2000, 400)))).rejects.toThrow(/ni une bande/);
    await expect(service().deposer(ORG, 'u1', 'affiche', fichier(png(512, 512)))).rejects.toThrow(/Usage inconnu/);
    await expect(service().deposer(ORG, 'u1', 'constructor', fichier(png(512, 512)))).rejects.toThrow(/Usage inconnu/);
    await expect(service().deposer(ORG, 'u1', 'logo-club', undefined)).rejects.toThrow(/Aucune image/);
    expect(envoyes).toEqual([]);
  });

  it('les droits d’abord : un membre sans rôle de gestion, ou un inconnu, ne dépose rien', async () => {
    await expect(service('STAFF').deposer(ORG, 'u1', 'logo-club', fichier(png(512, 512)))).rejects.toBeInstanceOf(ForbiddenException);
    await expect(service(null).deposer(ORG, 'u1', 'logo-club', fichier(png(512, 512)))).rejects.toBeInstanceOf(ForbiddenException);
    // Le super admin, si (le back-office crée les clubs).
    await expect(service(null, 'SUPER_ADMIN').deposer(ORG, 'u1', 'logo-club', fichier(png(512, 512)))).resolves.toBeDefined();
  });

  it('sans compartiment configuré : éteint, et il le dit', async () => {
    const eteint = new ImagesService(prisma('ORG_ADMIN'), null, '');
    expect(eteint.disponible).toBe(false);
    await expect(eteint.deposer(ORG, 'u1', 'logo-club', fichier(png(512, 512)))).rejects.toThrow(/pas encore branché/);
  });

  it('le compartiment ne se crée qu’entièrement configuré ; l’adresse perd son « / » final', () => {
    const base = { endpoint: '', accessKey: 'a', secretKey: 's', bucket: 'b', region: 'auto', publicUrl: 'https://i.test/' };
    expect(creerDepotS3(base)).not.toBeNull();
    expect(creerDepotS3({ ...base, secretKey: '' })).toBeNull();
    expect(creerDepotS3({ ...base, publicUrl: '' })).toBeNull();
    expect(creerDepotS3(undefined)).toBeNull();
    expect(adressePublique(base)).toBe('https://i.test');
  });
});
