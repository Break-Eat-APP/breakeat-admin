/**
 * La copie locale des lieux (01/12/2026) : montrée tout de suite à
 * l'ouverture, seulement si elle est récente et bien formée.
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
    },
  };
});
jest.mock('@lib/api/mobile-api', () => ({}), { virtual: true });

import { AGE_MAX_COPIE_MS, copieUtilisable, ecrireLieuxRecents, lireLieuxRecents } from '../lieux-recents';

const lieu = { id: 'v1', name: 'Le Mans FC' } as never;

describe('la copie locale des lieux (01/12/2026)', () => {
  const T = 1_800_000_000_000;

  it('récente et non vide : utilisable', () => {
    expect(copieUtilisable({ enregistreeLe: T, lieux: [lieu] }, T + 60_000)).toBe(true);
  });

  it('trop vieille, vide, venue du futur ou mal formée : non', () => {
    expect(copieUtilisable({ enregistreeLe: T, lieux: [lieu] }, T + AGE_MAX_COPIE_MS + 1)).toBe(false);
    expect(copieUtilisable({ enregistreeLe: T, lieux: [] }, T)).toBe(false);
    expect(copieUtilisable({ enregistreeLe: T + 60_000, lieux: [lieu] }, T)).toBe(false);
    expect(copieUtilisable({ lieux: [lieu] }, T)).toBe(false);
    expect(copieUtilisable(null, T)).toBe(false);
    expect(copieUtilisable('texte', T)).toBe(false);
  });

  it('écrite puis relue ; une liste vide n’écrase pas la copie', async () => {
    await ecrireLieuxRecents([lieu], T);
    await ecrireLieuxRecents([], T + 1_000);
    await expect(lireLieuxRecents(T + 2_000)).resolves.toEqual([lieu]);
    await expect(lireLieuxRecents(T + AGE_MAX_COPIE_MS + 10)).resolves.toBeNull();
  });
});
