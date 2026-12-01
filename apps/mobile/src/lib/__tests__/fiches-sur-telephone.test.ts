/**
 * Les calendriers déjà consultés, gardés sur le téléphone (01/12/2026), et
 * cloisonnés par compte (audit Codex du 01/12/2026, 1.7.118).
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
  AGE_MAX_FICHE_MS,
  FICHES_TELEPHONE_MAX,
  ecrireFicheSurTelephone,
  fichesValides,
  lireFicheSurTelephone,
  oublierFichesSurTelephone,
} from '../fiches-sur-telephone';

const T = 1_800_000_000_000;
const lieu = (id: string) => ({ id, name: `Lieu ${id}`, saison: [] }) as never;
/** Une fiche telle que la reçoit un MEMBRE du groupe : un match privé dedans. */
const ficheAvecMatchPrive = { id: 'v1', name: 'Le Mans FC', saison: [{ id: 'e-prive', name: 'Match du groupe' }] } as never;

beforeEach(() => oublierFichesSurTelephone());

describe('les calendriers gardés sur le téléphone', () => {
  it('écrite puis relue ; trop vieille : oubliée', async () => {
    await ecrireFicheSurTelephone(lieu('a'), 'A', T);
    expect(await lireFicheSurTelephone('a', 'A', T + 60_000)).toMatchObject({ id: 'a' });
    expect(await lireFicheSurTelephone('a', 'A', T + AGE_MAX_FICHE_MS + 1)).toBeNull();
    expect(await lireFicheSurTelephone('inconnu', 'A', T)).toBeNull();
  });

  it('ne garde que les plus récentes', async () => {
    for (let i = 0; i <= FICHES_TELEPHONE_MAX; i++) await ecrireFicheSurTelephone(lieu(`l${i}`), 'A', T + i);
    expect(await lireFicheSurTelephone('l0', 'A', T + 100)).toBeNull();
    expect(await lireFicheSurTelephone(`l${FICHES_TELEPHONE_MAX}`, 'A', T + 100)).not.toBeNull();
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

describe('cloisonnés par compte (audit Codex du 01/12/2026)', () => {
  it('compte A (membre du groupe) → déconnexion → compte B ou sans compte : aucun match privé de A', async () => {
    await ecrireFicheSurTelephone(ficheAvecMatchPrive, 'A', T);
    // Avant même la déconnexion, un autre compte ne lit pas la fiche de A.
    expect(await lireFicheSurTelephone('v1', 'B', T)).toBeNull();
    expect(await lireFicheSurTelephone('v1', null, T)).toBeNull();
    await oublierFichesSurTelephone();
    expect(await lireFicheSurTelephone('v1', 'A', T)).toBeNull();
    expect(await lireFicheSurTelephone('v1', 'B', T)).toBeNull();
    expect(await lireFicheSurTelephone('v1', null, T)).toBeNull();
  });

  it('l’ancienne copie sans compte (1.7.117) n’est jamais relue, et part', async () => {
    await AsyncStorage.setItem('break_eat_fiches_lieux', JSON.stringify({ v1: { a: T, lieu: ficheAvecMatchPrive } }));
    expect(await lireFicheSurTelephone('v1', null, T)).toBeNull();
    await ecrireFicheSurTelephone(lieu('a'), null, T);
    expect(await AsyncStorage.getItem('break_eat_fiches_lieux')).toBeNull();
  });
});

describe('effacement et écriture en cours (relecture Codex de 1.7.118)', () => {
  it('une écriture commencée avant la déconnexion ne recrée pas la fiche', async () => {
    const ecriture = ecrireFicheSurTelephone(ficheAvecMatchPrive, 'A', T);
    await oublierFichesSurTelephone();
    await ecriture;
    expect(await lireFicheSurTelephone('v1', 'A', T)).toBeNull();
  });
});
