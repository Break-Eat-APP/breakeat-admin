/**
 * LE RENOUVELLEMENT SUR UN RÉSEAU DE STADE (audit Codex du 04/12/2026).
 *
 * Une panne pendant le renouvellement (réseau coupé, 5xx) était prise pour un
 * refus : la session était effacée et le client déconnecté en plein match.
 * Seul un refus explicite du serveur (400, 401, 403) doit déconnecter.
 */
const mockEtat = {
  token: 'acces-expire' as string | null,
  refreshToken: 'renouvellement' as string | null,
  setToken: jest.fn(async (t: string, r?: string) => {
    mockEtat.token = t;
    if (r) mockEtat.refreshToken = r;
  }),
  clearAuth: jest.fn(async () => {
    mockEtat.token = null;
    mockEtat.refreshToken = null;
  }),
};
const mockRequete = jest.fn();

jest.mock('react-native', () => ({ Platform: { OS: 'ios' } }));
jest.mock('@lib/config/env', () => ({ ENV: { API_URL: 'https://api.test' } }), { virtual: true });
jest.mock('@store/auth.store', () => ({ useAuthStore: { getState: () => mockEtat } }), { virtual: true });
jest.mock('../api/reprise-lecture', () => ({
  fetchAvecReprises: (url: string, init: RequestInit) => mockRequete(url, init),
}));

import { ApiError, apiRegisterPushToken } from '../api/mobile-api';

const reponse = (status: number, corps: unknown = { ok: true }) =>
  ({
    status,
    ok: status >= 200 && status < 300,
    json: async () => corps,
    text: async () => JSON.stringify(corps),
    statusText: String(status),
  }) as unknown as Response;

const fetchRenouvellement = jest.fn();

beforeEach(() => {
  mockEtat.token = 'acces-expire';
  mockEtat.refreshToken = 'renouvellement';
  mockEtat.setToken.mockClear();
  mockEtat.clearAuth.mockClear();
  mockRequete.mockReset();
  fetchRenouvellement.mockReset();
  (globalThis as unknown as { fetch: unknown }).fetch = fetchRenouvellement;
  // Première requête : 401 (jeton expiré) ; la suivante dépend du test.
  mockRequete.mockImplementation(async (_url: string, init: RequestInit) => {
    const auth = (init.headers as Record<string, string>).Authorization;
    return auth === 'Bearer acces-neuf' ? reponse(200) : reponse(401);
  });
});

describe('renouvellement de session', () => {
  it('jeton expiré, renouvellement réussi : la requête est rejouée', async () => {
    fetchRenouvellement.mockResolvedValue(reponse(200, { accessToken: 'acces-neuf', refreshToken: 'r2' }));
    await expect(apiRegisterPushToken('t', 'ios')).resolves.toBeUndefined();
    expect(mockEtat.setToken).toHaveBeenCalledWith('acces-neuf', 'r2');
    expect(mockEtat.clearAuth).not.toHaveBeenCalled();
  });

  it('réseau coupé pendant le renouvellement : la session est GARDÉE, erreur à réessayer', async () => {
    fetchRenouvellement.mockRejectedValue(new TypeError('Network request failed'));
    const erreur = await apiRegisterPushToken('t', 'ios').catch((e: unknown) => e);
    expect(erreur).toBeInstanceOf(ApiError);
    expect((erreur as ApiError).status).toBe(503);
    expect(mockEtat.clearAuth).not.toHaveBeenCalled();
    expect(mockEtat.token).toBe('acces-expire');
    // Deux essais avant de conclure à la panne.
    expect(fetchRenouvellement).toHaveBeenCalledTimes(2);
  });

  it('un 500 puis un succès : le second essai sauve la session', async () => {
    fetchRenouvellement
      .mockResolvedValueOnce(reponse(502, {}))
      .mockResolvedValueOnce(reponse(200, { accessToken: 'acces-neuf' }));
    await expect(apiRegisterPushToken('t', 'ios')).resolves.toBeUndefined();
    expect(mockEtat.clearAuth).not.toHaveBeenCalled();
  });

  it('refus explicite du serveur (401) : la session est effacée', async () => {
    fetchRenouvellement.mockResolvedValue(reponse(401, {}));
    const erreur = await apiRegisterPushToken('t', 'ios').catch((e: unknown) => e);
    expect((erreur as ApiError).status).toBe(401);
    expect(mockEtat.clearAuth).toHaveBeenCalled();
    expect(fetchRenouvellement).toHaveBeenCalledTimes(1);
  });
});
