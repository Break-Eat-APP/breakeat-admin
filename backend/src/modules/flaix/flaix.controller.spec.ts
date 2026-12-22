import { FlaixController } from './flaix.controller';
import type { CommandeFlaix } from './commandes-client-flaix.service';

/**
 * L'IMAGE DU LIEU SUR LE TICKET FLAIX (26/11/2026) : retrouvée par l'événement
 * importé, sinon par le nom court du lieu ; une copie, jamais la liste en cache.
 */
const commande = (p: Partial<CommandeFlaix>): CommandeFlaix =>
  ({ id: 'j', numero: '1', passeeLe: '2026-11-26T00:00:00Z', lieu: 'Stade', ...p }) as CommandeFlaix;

describe('FlaixController — image du lieu sur les commandes Flaix', () => {
  it('par l’événement importé d’abord, puis par le lieu ; sinon rien', async () => {
    const enCache = [
      commande({ id: 'a', evenementId: '113', lieuId: 'stade-marie-marvingt' }),
      commande({ id: 'b', evenementId: '999', lieuId: 'guillaume-stadium' }),
      commande({ id: 'c', evenementId: null, lieuId: 'inconnu' }),
    ];
    const prisma = {
      user: { findUnique: async () => ({ email: 'client@test.fr' }) },
      event: {
        findMany: async () => [
          { flaixEventId: '113', venue: { photoUrl: 'https://img/lemans.jpg', organization: { logoUrl: 'https://img/club.png' } } },
        ],
      },
      venue: {
        findMany: async () => [
          { flaixVenueId: 'guillaume-stadium', photoUrl: null, organization: { logoUrl: 'https://img/guillaume.png' } },
        ],
      },
    };
    const ctrl = new FlaixController(
      {} as never,
      prisma as never,
      { pourEmail: async () => ({ active: true, commandes: enCache }) } as never,
      { surveiller: async () => undefined } as never,
      {} as never,
    );

    const r = await ctrl.mesCommandes({ sub: 'u1' } as never);
    expect(r.commandes.map((c) => [c.id, c.lieuPhotoUrl ?? null, c.lieuLogoUrl ?? null])).toEqual([
      ['a', 'https://img/lemans.jpg', 'https://img/club.png'],
      ['b', null, 'https://img/guillaume.png'],
      ['c', null, null],
    ]);
    // La liste en cache n'est pas modifiée.
    expect(enCache[0].lieuPhotoUrl).toBeUndefined();
  });
});

/**
 * « ENVOYER À UN PROCHE » (audit du 22/12/2026) : un lien déjà donné se rend
 * sans appeler Flaix ; Flaix muet = « réessaie » (503), pas « introuvable ».
 */
describe('FlaixController — le lien du bon d’une commande Flaix', () => {
  const JETON = 'jeton_flaix_123';
  const construire = (opts: { existant?: unknown; reponse?: unknown }) => {
    const appels = { flaix: 0, crees: 0 };
    const ctrl = new FlaixController(
      {} as never,
      { user: { findUnique: async () => ({ email: 'client@test.fr' }) } } as never,
      {
        pourEmail: async () => {
          appels.flaix += 1;
          return opts.reponse;
        },
      } as never,
      { surveiller: async () => undefined } as never,
      {
        lienFlaixExistant: async () => opts.existant ?? null,
        pourCommandeFlaix: async () => {
          appels.crees += 1;
          return { code: 'nouveau', url: 'https://x/bon/nouveau' };
        },
      } as never,
    );
    return { ctrl, appels };
  };

  it('rend le lien déjà donné sans lire la liste Flaix', async () => {
    const { ctrl, appels } = construire({ existant: { code: 'deja', url: 'https://x/bon/deja' } });
    await expect(ctrl.bon(JETON, { sub: 'u1' } as never)).resolves.toEqual({ code: 'deja', url: 'https://x/bon/deja' });
    expect(appels).toEqual({ flaix: 0, crees: 0 });
  });

  it('Flaix indisponible : 503 « réessaie », pas 404', async () => {
    const { ctrl } = construire({ reponse: { active: true, indisponible: true, commandes: [] } });
    await expect(ctrl.bon(JETON, { sub: 'u1' } as never)).rejects.toMatchObject({ status: 503 });
  });

  it('Flaix a répondu sans cette commande : 404', async () => {
    const { ctrl } = construire({ reponse: { active: true, commandes: [commande({ id: 'autre_jeton_1' })] } });
    await expect(ctrl.bon(JETON, { sub: 'u1' } as never)).rejects.toMatchObject({ status: 404 });
  });

  it('la commande est dans la liste : le lien est créé', async () => {
    const { ctrl, appels } = construire({ reponse: { active: true, commandes: [commande({ id: JETON })] } });
    await expect(ctrl.bon(JETON, { sub: 'u1' } as never)).resolves.toMatchObject({ code: 'nouveau' });
    expect(appels).toEqual({ flaix: 1, crees: 1 });
  });
});
