/**
 * LE JETON PUSH APRÈS UNE DÉCONNEXION SANS RÉSEAU, ET SON RENOUVELLEMENT
 * (22/11/2026, BUG-2026-045 et BUG-2026-048, audit Codex du 21/11).
 */
const mockStockage = new Map<string, string>();
const mockRegister = jest.fn();
const mockUnregister = jest.fn();
const mockRetirer = jest.fn();
const mockGetToken = jest.fn();
const mockGetDevice = jest.fn();
let mockEcouteurJeton: ((t?: { data: unknown }) => void) | null = null;

jest.mock('react-native', () => ({ Platform: { OS: 'ios' } }));
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { isDevice: true, expoConfig: { extra: { eas: { projectId: 'projet' } } } },
}));
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: async (k: string) => mockStockage.get(k) ?? null,
    setItem: async (k: string, v: string) => void mockStockage.set(k, v),
    removeItem: async (k: string) => void mockStockage.delete(k),
  },
}));
// L'alias `@lib` n'est pas résolu par Jest ici : module virtuel.
jest.mock(
  '@lib/api/mobile-api',
  () => ({
    apiRegisterPushToken: (...a: unknown[]) => mockRegister(...a),
    apiUnregisterPushToken: (...a: unknown[]) => mockUnregister(...a),
    apiRetirerJetonPush: (...a: unknown[]) => mockRetirer(...a),
  }),
  { virtual: true },
);
jest.mock('expo-notifications', () => ({
  setNotificationHandler: () => undefined,
  getPermissionsAsync: async () => ({ status: 'granted' }),
  requestPermissionsAsync: async () => ({ status: 'granted' }),
  getExpoPushTokenAsync: () => mockGetToken(),
  getDevicePushTokenAsync: () => mockGetDevice(),
  addPushTokenListener: (cb: (t?: { data: unknown }) => void) => {
    mockEcouteurJeton = cb;
    return { remove: () => (mockEcouteurJeton = null) };
  },
}));

import {
  changerDeComptePush,
  ecouterRenouvellementJeton,
  enregistrerPush,
  oublierPush,
  rejouerRetraitEnAttente,
} from '../push-notifications';

const CLE = 'push:retrait-en-attente';
const JETON = 'ExponentPushToken[appareil]';

beforeEach(async () => {
  mockStockage.clear();
  [mockRegister, mockUnregister, mockRetirer, mockGetToken, mockGetDevice].forEach((m) => m.mockReset());
  mockGetToken.mockResolvedValue({ data: JETON });
  mockGetDevice.mockResolvedValue({ type: 'ios', data: 'apns-1' });
  // Repart d'un module sans jeton retenu.
  mockUnregister.mockResolvedValue(undefined);
  await oublierPush();
  mockUnregister.mockReset();
});

describe('déconnexion sans réseau', () => {
  it('garde le jeton à retirer quand le retrait échoue', async () => {
    await enregistrerPush();
    mockUnregister.mockRejectedValueOnce(new Error('hors ligne'));
    await oublierPush();
    expect(mockStockage.get(CLE)).toBe(JETON);
  });

  it('ne garde rien quand le retrait réussit', async () => {
    await enregistrerPush();
    mockUnregister.mockResolvedValueOnce(undefined);
    await oublierPush();
    expect(mockStockage.has(CLE)).toBe(false);
  });

  it('rejoue le retrait plus tard, puis l’oublie', async () => {
    mockStockage.set(CLE, JETON);
    mockRetirer.mockResolvedValueOnce(undefined);
    await rejouerRetraitEnAttente();
    expect(mockRetirer).toHaveBeenCalledWith(JETON);
    expect(mockStockage.has(CLE)).toBe(false);
  });

  it('garde le retrait si le réseau manque encore', async () => {
    mockStockage.set(CLE, JETON);
    mockRetirer.mockRejectedValueOnce(new Error('hors ligne'));
    await rejouerRetraitEnAttente();
    expect(mockStockage.get(CLE)).toBe(JETON);
  });

  it('un nouveau compte qui reprend l’appareil efface le retrait en attente : il ne perdra pas son jeton', async () => {
    mockStockage.set(CLE, JETON);
    mockRegister.mockResolvedValueOnce(undefined);
    await enregistrerPush();
    expect(mockRegister).toHaveBeenCalledWith(JETON, 'ios');
    expect(mockStockage.has(CLE)).toBe(false);
    await rejouerRetraitEnAttente();
    expect(mockRetirer).not.toHaveBeenCalled();
  });
});

describe('course entre le retrait rejoué et un nouveau compte (vérification Codex du 22/11)', () => {
  it('l’enregistrement attend le retrait en route : il n’est jamais défait par lui', async () => {
    mockStockage.set(CLE, JETON);
    const ordre: string[] = [];
    let terminerRetrait: () => void = () => undefined;
    mockRetirer.mockImplementation(
      () =>
        new Promise<void>((r) => {
          terminerRetrait = () => {
            ordre.push('retrait');
            r();
          };
        }),
    );
    mockRegister.mockImplementation(async () => {
      ordre.push('enregistrement');
    });

    const retrait = rejouerRetraitEnAttente();
    await new Promise<void>((r) => setImmediate(() => r()));
    const enregistrement = enregistrerPush();
    await new Promise<void>((r) => setImmediate(() => r()));
    expect(mockRegister).not.toHaveBeenCalled();

    terminerRetrait();
    await Promise.all([retrait, enregistrement]);
    expect(ordre).toEqual(['retrait', 'enregistrement']);
    expect(mockStockage.has(CLE)).toBe(false);
  });
});

describe('renouvellement du jeton', () => {
  it('réenregistre le nouveau jeton dès que le système le renouvelle', async () => {
    await enregistrerPush();
    expect(mockRegister).toHaveBeenCalledTimes(1);

    const arreter = ecouterRenouvellementJeton();
    mockGetDevice.mockResolvedValue({ type: 'ios', data: 'apns-2' });
    mockGetToken.mockResolvedValue({ data: 'ExponentPushToken[nouveau]' });
    mockEcouteurJeton?.({ data: 'apns-2' });
    await new Promise<void>((r) => setImmediate(() => r()));
    expect(mockRegister).toHaveBeenLastCalledWith('ExponentPushToken[nouveau]', 'ios');

    arreter();
    expect(mockEcouteurJeton).toBeNull();
  });
});

const attendre = () => new Promise<void>((r) => setImmediate(() => r()));

describe('la boucle iOS du 04/12/2026 (BUG-2026-080)', () => {
  it('notre propre demande de jeton réveille l’écouteur : il ne relance rien', async () => {
    // Comme iOS : chaque demande de jeton d'appareil prévient l'écouteur.
    mockGetDevice.mockImplementation(async () => {
      mockEcouteurJeton?.({ data: 'apns-1' });
      return { type: 'ios', data: 'apns-1' };
    });
    const arreter = ecouterRenouvellementJeton();
    await enregistrerPush();
    for (let i = 0; i < 5; i++) await attendre();
    expect(mockGetDevice).toHaveBeenCalledTimes(1);
    expect(mockRegister).toHaveBeenCalledTimes(1);
    arreter();
  });

  it('le même jeton d’appareil, renvoyé plus tard, ne relance rien non plus', async () => {
    const arreter = ecouterRenouvellementJeton();
    await enregistrerPush();
    mockEcouteurJeton?.({ data: 'apns-1' });
    await attendre();
    expect(mockGetDevice).toHaveBeenCalledTimes(1);
    arreter();
  });

  it('des appels simultanés (accueil, profil) n’envoient qu’un enregistrement', async () => {
    mockRegister.mockRejectedValue(new Error('401'));
    const resultats = await Promise.all([enregistrerPush(), enregistrerPush(), enregistrerPush()]);
    expect(resultats).toEqual([false, false, false]);
    expect(mockRegister).toHaveBeenCalledTimes(1);
  });
});

describe('« aucun appareil inscrit » après un changement de compte (04/12/2026)', () => {
  it('un autre compte connecté sans déconnexion réenregistre le jeton pour lui', async () => {
    await enregistrerPush();
    changerDeComptePush();
    await enregistrerPush();
    expect(mockRegister).toHaveBeenCalledTimes(2);
  });

  it('le même compte ne réenvoie pas le jeton déjà inscrit', async () => {
    await enregistrerPush();
    await enregistrerPush();
    expect(mockRegister).toHaveBeenCalledTimes(1);
  });

  it('un enregistrement de l’ancien compte arrivé en retard ne compte pas pour le nouveau', async () => {
    let terminer: () => void = () => undefined;
    mockRegister.mockImplementationOnce(() => new Promise<void>((r) => (terminer = r)));
    mockRetirer.mockResolvedValue(undefined);
    const ancien = enregistrerPush();
    await attendre();
    // Déconnexion, puis un autre compte, pendant que le POST voyage.
    await oublierPush();
    const nouveau = enregistrerPush();
    await attendre();
    expect(mockRegister).toHaveBeenCalledTimes(1);

    terminer();
    expect(await ancien).toBe(false);
    expect(await nouveau).toBe(true);
    // Le jeton est retiré à l'ancien compte, PUIS enregistré pour le nouveau.
    expect(mockRetirer).toHaveBeenCalledWith(JETON);
    expect(mockRegister).toHaveBeenCalledTimes(2);
    expect(mockRetirer.mock.invocationCallOrder[0]).toBeLessThan(
      mockRegister.mock.invocationCallOrder[1],
    );
  });
});

describe('déconnexion sur une session morte (04/12/2026)', () => {
  it('le retrait refusé qui ramène à la déconnexion ne relance pas le même retrait', async () => {
    await enregistrerPush();
    // Le 401 du retrait mène à `clearAuth`, qui rappelle `oublierPush`.
    mockUnregister.mockImplementationOnce(async () => {
      await oublierPush();
      throw new Error('401');
    });
    await oublierPush();
    expect(mockUnregister).toHaveBeenCalledTimes(1);
    expect(mockStockage.get(CLE)).toBe(JETON);
  });
});
