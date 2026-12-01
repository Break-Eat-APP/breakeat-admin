/**
 * LES FAVORIS (21/11/2026), PAR COMPTE (01/12/2026, décision de Rémi).
 *
 * Le téléphone fait foi ; le serveur reçoit la liste du compte connecté, pour
 * que les campagnes d'un lieu atteignent ceux qui le suivent. Chaque compte a
 * ses favoris sur le téléphone ; personne ne lit ceux d'un autre.
 */
const mockRemplacer = jest.fn();
const mockEtat: { token: string | null; user: { id: string } | null } = { token: null, user: null };
const mockStockage = new Map<string, string>();
const mockSetItemEnPanne = { oui: false };

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: (k: string) => Promise.resolve(mockStockage.get(k) ?? null),
    setItem: (k: string, v: string) => {
      if (mockSetItemEnPanne.oui) return Promise.reject(new Error('disque'));
      mockStockage.set(k, v);
      return Promise.resolve();
    },
    removeItem: (k: string) => {
      mockStockage.delete(k);
      return Promise.resolve();
    },
  },
}));
// L'alias `@lib` / `@store` n'est pas résolu par Jest ici : modules virtuels.
jest.mock(
  '@lib/api/mobile-api',
  () => ({ apiRemplacerFavoris: (...a: unknown[]) => mockRemplacer(...a) }),
  { virtual: true },
);
jest.mock('@store/auth.store', () => ({ useAuthStore: { getState: () => mockEtat } }), { virtual: true });

import { ecrireFavoris, envoyerFavoris, lireFavoris, type LieuFavori } from '../favoris';

const velodrome: LieuFavori = { id: 'v1', name: 'Vélodrome', photoUrl: null, imageUrl: null };
const arena: LieuFavori = { id: 'v2', name: 'Aréna', photoUrl: null, imageUrl: null };
const connecte = (id: string) => {
  mockEtat.token = 'jeton';
  mockEtat.user = { id };
};

beforeEach(() => {
  mockRemplacer.mockReset().mockResolvedValue(undefined);
  mockEtat.token = null;
  mockEtat.user = null;
  mockStockage.clear();
  mockSetItemEnPanne.oui = false;
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
});

describe('la copie serveur', () => {
  it('connecté : la liste entière part au serveur, en identifiants', async () => {
    connecte('a');
    await ecrireFavoris([velodrome, arena], 'a');
    expect(mockRemplacer).toHaveBeenCalledWith(['v1', 'v2']);
  });

  it('visiteur anonyme : rien ne part, le favori reste sur le téléphone', async () => {
    await ecrireFavoris([velodrome], null);
    expect(mockRemplacer).not.toHaveBeenCalled();
    expect(await lireFavoris(null)).toEqual([velodrome]);
  });

  it('jamais la liste d’un compte avec le jeton d’un autre', async () => {
    connecte('b');
    await envoyerFavoris([velodrome], 'a');
    expect(mockRemplacer).not.toHaveBeenCalled();
  });

  it('une liste vidée part aussi : le serveur doit oublier les anciens favoris', async () => {
    connecte('a');
    await envoyerFavoris([], 'a');
    expect(mockRemplacer).toHaveBeenCalledWith([]);
  });

  it('un réseau coupé ne lève pas : le cœur ne doit jamais casser', async () => {
    connecte('a');
    mockRemplacer.mockRejectedValue(new Error('réseau'));
    await expect(ecrireFavoris([velodrome], 'a')).resolves.toBeUndefined();
  });

  it('un stockage local en panne n’empêche pas la copie serveur', async () => {
    connecte('a');
    mockSetItemEnPanne.oui = true;
    await ecrireFavoris([velodrome], 'a');
    expect(mockRemplacer).toHaveBeenCalledWith(['v1']);
  });
});

describe('par compte (décision de Rémi, 01/12/2026)', () => {
  it('les favoris de A ne sont lus ni par B ni sans compte, et reviennent à A', async () => {
    await ecrireFavoris([velodrome], 'a');
    expect(await lireFavoris('b')).toEqual([]);
    expect(await lireFavoris(null)).toEqual([]);
    expect(await lireFavoris('a')).toEqual([velodrome]);
  });

  it('un cœur posé sans compte suit le compte qui se connecte, une seule fois', async () => {
    await ecrireFavoris([velodrome], 'a');
    await ecrireFavoris([arena, velodrome], null);
    expect(await lireFavoris('a')).toEqual([velodrome, arena]);
    // Rattachés : le visiteur n'a plus rien, B ne les reçoit pas.
    expect(await lireFavoris(null)).toEqual([]);
    expect(await lireFavoris('b')).toEqual([]);
  });

  it('l’ancienne liste sans compte va au premier compte qui la lit, puis disparaît', async () => {
    mockStockage.set('break_eat_favoris', JSON.stringify([velodrome]));
    expect(await lireFavoris('remi')).toEqual([velodrome]);
    expect(mockStockage.has('break_eat_favoris')).toBe(false);
    expect(await lireFavoris('b')).toEqual([]);
    expect(await lireFavoris('remi')).toEqual([velodrome]);
  });

  it('un enregistrement abîmé ne casse rien', async () => {
    mockStockage.set('break_eat_favoris:a', '{pas du json');
    expect(await lireFavoris('a')).toEqual([]);
  });
});
