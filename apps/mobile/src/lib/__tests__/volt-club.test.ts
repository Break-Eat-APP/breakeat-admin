// Le stockage du téléphone, en mémoire : il survit à un « redémarrage » du module.
const mockStockage = new Map<string, string>();
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async (k: string) => mockStockage.get(k) ?? null),
  setItem: jest.fn(async (k: string, v: string) => void mockStockage.set(k, v)),
  removeItem: jest.fn(async (k: string) => void mockStockage.delete(k)),
}));

import type { CarteVoltClub, MissionVoltClub } from '../api/mobile-api';
import {
  avancementMission,
  cartesDeMission,
  compteAlbum,
  compteMission,
  libelleAlbum,
  eurosCourts,
  missionEnCours,
  nombreAReveler,
  noterNouvelles,
  oublierNouvelles,
  peutRevendre,
  rareteDe,
} from '../volt-club';

const carte = (id: string, p: Partial<CarteVoltClub> = {}): CarteVoltClub => ({
  id,
  nom: id,
  numero: null,
  poste: null,
  imageUrl: null,
  rarete: 'COMMUNE',
  gagnee: false,
  gagneeLe: null,
  revendue: false,
  nouvelle: false,
  valeurRevente: 0,
  ...p,
});

const mission = (p: Partial<MissionVoltClub> = {}): MissionVoltClub => ({
  rang: 1,
  libelle: 'x',
  unite: 'commandes',
  seuil: 3,
  valeur: 0,
  gagne: false,
  carteIds: [],
  ...p,
});

describe('VOLT CLUB (affichage)', () => {
  it('formate les euros sans décimales inutiles', () => {
    expect(eurosCourts(2000)).toBe('20 €');
    expect(eurosCourts(1250)).toBe('12,50 €');
  });

  it('compte une mission selon son unité, au singulier comme au pluriel', () => {
    expect(compteMission(mission({ unite: 'matchs', seuil: 3, valeur: 2 }))).toBe('2 / 3 matchs');
    expect(compteMission(mission({ unite: 'commandes', seuil: 1, valeur: 0 }))).toBe(
      '0 / 1 commande',
    );
    expect(compteMission(mission({ unite: 'euros', seuil: 2000, valeur: 1250 }))).toBe(
      '12,50 € / 20 €',
    );
    // Réussie : pleine, même si le serveur a borné autrement.
    expect(compteMission(mission({ seuil: 3, valeur: 1, gagne: true }))).toBe('3 / 3 commandes');
  });

  it('remplit la jauge au prorata, bornée de 0 à 1', () => {
    expect(avancementMission(mission({ seuil: 4, valeur: 1 }))).toBe(0.25);
    expect(avancementMission(mission({ seuil: 4, valeur: 9 }))).toBe(1);
    expect(avancementMission(mission({ seuil: 4, valeur: 0, gagne: true }))).toBe(1);
    expect(avancementMission(mission({ seuil: 0, valeur: 2 }))).toBe(0);
  });

  it('désigne la première mission non réussie', () => {
    const niveaux = [mission({ rang: 1 }), mission({ rang: 2 }), mission({ rang: 3 })];
    expect(missionEnCours({ gagnes: 1, niveaux })?.rang).toBe(2);
    expect(missionEnCours({ gagnes: 3, niveaux })).toBeNull();
  });

  it('compte l’album sans les cartes revendues', () => {
    const cartes = [carte('a', { gagnee: true }), carte('b'), carte('c', { revendue: true })];
    expect(compteAlbum(cartes)).toEqual({ gagnees: 1, total: 2 });
    expect(libelleAlbum({ gagnees: 1, total: 5 })).toBe('1 carte sur 5');
    expect(libelleAlbum({ gagnees: 3, total: 6 })).toBe('3 cartes sur 6');
  });

  it('range les cartes d’une mission dans l’ordre de l’album', () => {
    const cartes = [carte('a'), carte('b'), carte('c')];
    expect(cartesDeMission(mission({ carteIds: ['c', 'a'] }), cartes).map((c) => c.id)).toEqual([
      'a',
      'c',
    ]);
  });

  it('ne propose la revente que d’une carte à soi, programme ouvert, prix positif', () => {
    expect(peutRevendre({ ouvert: true }, { gagnee: true, valeurRevente: 50 })).toBe(true);
    expect(peutRevendre({ ouvert: false }, { gagnee: true, valeurRevente: 50 })).toBe(false);
    expect(peutRevendre({ ouvert: true }, { gagnee: false, valeurRevente: 50 })).toBe(false);
    expect(peutRevendre({ ouvert: true }, { gagnee: true, valeurRevente: 0 })).toBe(false);
  });

  it('retombe sur la rareté commune pour une valeur inconnue', () => {
    expect(rareteDe('LEGENDAIRE').libelle).toBe('Légendaire');
    expect(rareteDe('??').libelle).toBe('Commune');
  });

  it('garde les cartes à révéler d’une lecture à l’autre, jusqu’à ce qu’on les montre', () => {
    oublierNouvelles('v1');
    // L'écran du lieu lit le premier : la carte « a » est nouvelle.
    expect(noterNouvelles('v1', [carte('a', { nouvelle: true }), carte('b')])).toEqual(['a']);
    // L'écran VOLT CLUB lit ensuite : le serveur ne la dit plus nouvelle.
    expect(noterNouvelles('v1', [carte('a'), carte('b', { nouvelle: true })])).toEqual(['a', 'b']);
    expect(nombreAReveler('v1')).toBe(2);
    expect(nombreAReveler('v2')).toBe(0);
    oublierNouvelles('v1');
    expect(nombreAReveler('v1')).toBe(0);
  });

  it('retrouve les cartes à révéler après une fermeture de l’app', async () => {
    oublierNouvelles('v9');
    noterNouvelles('v9', [carte('x', { nouvelle: true })]);
    await Promise.resolve();
    // L'app est fermée : le module repart de zéro, le stockage reste.
    let rouvert: typeof import('../volt-club') | undefined;
    jest.isolateModules(() => {
      rouvert = require('../volt-club');
    });
    const m = rouvert as typeof import('../volt-club');
    expect(m.nombreAReveler('v9')).toBe(0);
    await m.restaurerNouvelles('v9');
    expect(m.nombreAReveler('v9')).toBe(1);
    // Montrées : le stockage aussi les oublie.
    m.oublierNouvelles('v9');
    await Promise.resolve();
    expect(mockStockage.has('volt_club_a_reveler:v9')).toBe(false);
  });
});
