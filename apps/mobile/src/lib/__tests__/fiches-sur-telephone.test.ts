/**
 * Les calendriers déjà consultés, gardés sur le téléphone (01/12/2026).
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

import {
  AGE_MAX_FICHE_MS,
  FICHES_TELEPHONE_MAX,
  ecrireFicheSurTelephone,
  fichesValides,
  lireFicheSurTelephone,
} from '../fiches-sur-telephone';

const T = 1_800_000_000_000;
const lieu = (id: string) => ({ id, name: `Lieu ${id}`, saison: [] }) as never;

describe('les calendriers gardés sur le téléphone', () => {
  it('écrite puis relue ; trop vieille : oubliée', async () => {
    await ecrireFicheSurTelephone(lieu('a'), T);
    expect(await lireFicheSurTelephone('a', T + 60_000)).toMatchObject({ id: 'a' });
    expect(await lireFicheSurTelephone('a', T + AGE_MAX_FICHE_MS + 1)).toBeNull();
    expect(await lireFicheSurTelephone('inconnu', T)).toBeNull();
  });

  it('ne garde que les plus récentes', async () => {
    for (let i = 0; i <= FICHES_TELEPHONE_MAX; i++) await ecrireFicheSurTelephone(lieu(`l${i}`), T + i);
    expect(await lireFicheSurTelephone('l0', T + 100)).toBeNull();
    expect(await lireFicheSurTelephone(`l${FICHES_TELEPHONE_MAX}`, T + 100)).not.toBeNull();
  });

  it('écarte une entrée mal formée, venue du futur, ou rangée sous un autre id', () => {
    expect(
      fichesValides(
        {
          ok: { a: T, lieu: { id: 'ok' } },
          futur: { a: T + 60_000, lieu: { id: 'futur' } },
          menteur: { a: T, lieu: { id: 'autre' } },
          vide: null,
          sansDate: { lieu: { id: 'sansDate' } },
        },
        T,
      ),
    ).toEqual({ ok: { a: T, lieu: { id: 'ok' } } });
    expect(fichesValides('texte', T)).toEqual({});
  });
});
