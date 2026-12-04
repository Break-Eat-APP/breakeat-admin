/**
 * Les copies locales (lieux, calendriers) partent avec le compte — audit
 * Codex du 01/12/2026 (1.7.118) : elles peuvent contenir les événements
 * PRIVÉS des groupes du compte.
 */
jest.mock('@react-native-async-storage/async-storage', () => {
  const memoire = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      getItem: (k: string) => Promise.resolve(memoire.get(k) ?? null),
      setItem: (k: string, v: string) => {
        memoire.set(k, v);
        return Promise.resolve();
      },
      removeItem: (k: string) => {
        memoire.delete(k);
        return Promise.resolve();
      },
    },
  };
});
const mockOublierPush = jest.fn(() => Promise.resolve());
const mockChangerDeComptePush = jest.fn();
const mockOublierLesFiches = jest.fn();
const mockOublierFichesSurTelephone = jest.fn(() => Promise.resolve());
const mockOublierLieuxRecents = jest.fn(() => Promise.resolve());
jest.mock(
  '@lib/push-notifications',
  () => ({ oublierPush: () => mockOublierPush(), changerDeComptePush: () => mockChangerDeComptePush() }),
  { virtual: true },
);
jest.mock('@lib/lieu-en-memoire', () => ({ oublierLesFiches: () => mockOublierLesFiches() }), { virtual: true });
jest.mock('@lib/fiches-sur-telephone', () => ({ oublierFichesSurTelephone: () => mockOublierFichesSurTelephone() }), {
  virtual: true,
});
jest.mock('@lib/lieux-recents', () => ({ oublierLieuxRecents: () => mockOublierLieuxRecents() }), { virtual: true });

import { useAuthStore } from '../auth.store';

const compte = (id: string) => ({ id, email: `${id}@exemple.test`, displayName: id });
const toutEfface = () => {
  expect(mockOublierLesFiches).toHaveBeenCalled();
  expect(mockOublierFichesSurTelephone).toHaveBeenCalled();
  expect(mockOublierLieuxRecents).toHaveBeenCalled();
};

beforeEach(async () => {
  await useAuthStore.getState().clearAuth();
  jest.clearAllMocks();
});

describe('les copies locales partent avec le compte', () => {
  it('à la déconnexion', async () => {
    await useAuthStore.getState().setAuth('jeton', compte('a'));
    await useAuthStore.getState().clearAuth();
    toutEfface();
  });

  it('quand un AUTRE compte se connecte sans déconnexion', async () => {
    await useAuthStore.getState().setAuth('jeton', compte('a'));
    jest.clearAllMocks();
    let jetonVu: string | null = null;
    mockChangerDeComptePush.mockImplementationOnce(() => {
      jetonVu = useAuthStore.getState().token;
    });
    await useAuthStore.getState().setAuth('jeton-b', compte('b'));
    toutEfface();
    // Le jeton push doit être réenregistré pour le nouveau compte (04/12/2026),
    // et la génération change APRÈS la pose de son jeton : un envoi parti avec
    // l'ancien jeton reste de l'ancienne génération.
    expect(mockChangerDeComptePush).toHaveBeenCalled();
    expect(jetonVu).toBe('jeton-b');
  });

  it('mais pas quand le même compte se reconnecte', async () => {
    await useAuthStore.getState().setAuth('jeton', compte('a'));
    jest.clearAllMocks();
    await useAuthStore.getState().setAuth('jeton-neuf', compte('a'));
    expect(mockOublierLesFiches).not.toHaveBeenCalled();
    expect(mockOublierFichesSurTelephone).not.toHaveBeenCalled();
    expect(mockChangerDeComptePush).not.toHaveBeenCalled();
  });
});
