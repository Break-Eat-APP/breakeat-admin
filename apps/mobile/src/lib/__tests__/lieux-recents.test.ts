/**
 * La copie locale des lieux (01/12/2026) : montrée tout de suite à
 * l'ouverture, seulement si elle est récente et bien formée — et seulement au
 * compte qui l'a vue (audit Codex du 01/12/2026, 1.7.118).
 */
const mockEcritureLente = { oui: false };
jest.mock('@react-native-async-storage/async-storage', () => {
  const memoire = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      getItem: (k: string) => Promise.resolve(memoire.get(k) ?? null),
      setItem: (k: string, v: string) => {
        // `mockEcritureLente` : l'écriture ne se pose qu'APRÈS 20 ms, pour
        // simuler une écriture encore en cours pendant la déconnexion.
        if (mockEcritureLente.oui) {
          return new Promise<void>((r) =>
            setTimeout(() => {
              memoire.set(k, v);
              r();
            }, 20),
          );
        }
        memoire.set(k, v);
        return Promise.resolve();
      },
      removeItem: (k: string) => {
        memoire.delete(k);
        return Promise.resolve();
      },
      getAllKeys: () => Promise.resolve([...memoire.keys()]),
      multiRemove: (ks: string[]) => {
        for (const k of ks) memoire.delete(k);
        return Promise.resolve();
      },
    },
  };
});
jest.mock('@lib/api/mobile-api', () => ({}), { virtual: true });

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AGE_MAX_COPIE_MS,
  copieUtilisable,
  ecrireLieuxRecents,
  lireLieuxRecents,
  oublierLieuxRecents,
} from '../lieux-recents';

const lieu = { id: 'v1', name: 'Le Mans FC' } as never;
const lieuPrive = { id: 'v-groupe', name: 'Tribune du groupe' } as never;

describe('la copie locale des lieux (01/12/2026)', () => {
  const T = 1_800_000_000_000;

  beforeEach(() => oublierLieuxRecents());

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
    await ecrireLieuxRecents([lieu], 'a', T);
    await ecrireLieuxRecents([], 'a', T + 1_000);
    await expect(lireLieuxRecents('a', T + 2_000)).resolves.toEqual([lieu]);
    await expect(lireLieuxRecents('a', T + AGE_MAX_COPIE_MS + 10)).resolves.toBeNull();
  });

  it('la copie du compte A n’est lue ni par B ni sans compte ; la déconnexion l’efface', async () => {
    await ecrireLieuxRecents([lieu, lieuPrive], 'a', T);
    await expect(lireLieuxRecents('b', T)).resolves.toBeNull();
    await expect(lireLieuxRecents(null, T)).resolves.toBeNull();
    await oublierLieuxRecents();
    await expect(lireLieuxRecents('a', T)).resolves.toBeNull();
  });

  it('l’ancienne copie sans compte (1.7.112) n’est jamais relue, et part', async () => {
    await AsyncStorage.setItem('break_eat_lieux_recents', JSON.stringify({ enregistreeLe: T, lieux: [lieuPrive] }));
    await expect(lireLieuxRecents(null, T)).resolves.toBeNull();
    await ecrireLieuxRecents([lieu], null, T);
    await expect(AsyncStorage.getItem('break_eat_lieux_recents')).resolves.toBeNull();
  });

  it('une écriture encore en cours pendant la déconnexion ne recrée pas la copie (relecture Codex)', async () => {
    mockEcritureLente.oui = true;
    try {
      const ecriture = ecrireLieuxRecents([lieuPrive], 'a', T);
      await oublierLieuxRecents();
      await ecriture;
      await expect(lireLieuxRecents('a', T)).resolves.toBeNull();
    } finally {
      mockEcritureLente.oui = false;
    }
  });
});
