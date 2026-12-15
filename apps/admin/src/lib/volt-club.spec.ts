import { corpsPaliers } from './api/admin-client';
import {
  cartesPrisesAilleurs,
  erreurDefisSaisie,
  phraseMission,
  saisieDepuisSeuil,
  seuilDepuisSaisie,
  versEnvoi,
  versSaisie,
  type DefiSaisi,
} from './volt-club';

const cartes = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7'].map((id) => ({ id }));
let n = 0;
const mission = (carteIds: string[], brique = 'COMMANDES_DANS_UN_MATCH', objectif = '3') => ({
  cle: ++n,
  brique,
  objectif,
  carteIds,
});
const defi = (nom: string, missions: DefiSaisi['missions']): DefiSaisi => ({ cle: ++n, nom, missions });

describe('VOLT CLUB console — les objectifs', () => {
  it('des euros tapés deviennent des centimes, dans les bornes du serveur', () => {
    expect(seuilDepuisSaisie('euros', '12,50')).toBe(1250);
    expect(seuilDepuisSaisie('euros', '30')).toBe(3000);
    expect(seuilDepuisSaisie('euros', '0,50')).toBeNull();
    expect(seuilDepuisSaisie('euros', '10001')).toBeNull();
    expect(seuilDepuisSaisie('euros', 'abc')).toBeNull();
  });

  it('un nombre de commandes ou de matchs est un entier de 1 à 1000', () => {
    expect(seuilDepuisSaisie('commandes', '3')).toBe(3);
    expect(seuilDepuisSaisie('matchs', '2,5')).toBeNull();
    expect(seuilDepuisSaisie('commandes', '0')).toBeNull();
    expect(seuilDepuisSaisie('commandes', '1001')).toBeNull();
  });

  it('relit un seuil enregistré, et dit la mission comme le client la lira', () => {
    expect(saisieDepuisSeuil('euros', 1250)).toBe('12,50');
    expect(saisieDepuisSeuil('euros', 3000)).toBe('30');
    expect(saisieDepuisSeuil('matchs', 4)).toBe('4');
    expect(phraseMission('COMMANDES_DANS_UN_MATCH', '3')).toBe('Commande 3 fois pendant un même match');
    expect(phraseMission('MONTANT_SAISON', '')).toBe('Dépense … € dans la saison');
    expect(phraseMission('MATCHS_AVEC_COMMANDE', '1')).toBe('Commande à 1 match de la saison');
    expect(phraseMission('SERIE_DE_MATCHS', '1')).toBe('Commande à 1 match');
  });
});

describe('VOLT CLUB console — la saisie des défis (5 missions, 6 cartes : Rémi, 08/12)', () => {
  it('l’image d’un défi (15/12/2026) : https ou rien, envoyée telle quelle', () => {
    const d = { ...defi('Derby', [mission(['c1'])]), imageUrl: ' https://images.exemple.fr/derby.jpg ' };
    expect(erreurDefisSaisie([d], cartes)).toBeNull();
    expect(versEnvoi([d])[0].imageUrl).toBe('https://images.exemple.fr/derby.jpg');
    expect(versEnvoi([defi('Sans', [mission(['c1'])])])[0].imageUrl).toBeNull();
    expect(erreurDefisSaisie([{ ...d, imageUrl: 'http://images.exemple.fr/derby.jpg' }], cartes)).toMatch(/https/);
    expect(versSaisie({ nom: 'Derby', imageUrl: 'https://x.fr/a.jpg', niveaux: [] }).imageUrl).toBe('https://x.fr/a.jpg');
    expect(versSaisie({ nom: 'Derby', niveaux: [] }).imageUrl).toBe('');
  });

  it('accepte 5 missions et 6 cartes', () => {
    const d = defi('Le défi du gardien', [
      mission(['c1', 'c2']),
      mission(['c3']),
      mission(['c4']),
      mission(['c5']),
      mission(['c6'], 'MONTANT_SAISON', '50'),
    ]);
    expect(erreurDefisSaisie([d], cartes)).toBeNull();
    expect(versEnvoi([d])[0].niveaux[4]).toEqual({ brique: 'MONTANT_SAISON', seuil: 5000, carteIds: ['c6'] });
  });

  it('refuse 6 missions, 7 cartes, une mission sans carte, une carte deux fois, un objectif vide', () => {
    const six = [1, 2, 3, 4, 5, 6].map((i) => mission([`c${i}`]));
    expect(erreurDefisSaisie([defi('A', six)], cartes)).toMatch(/1 à 5 missions/);
    expect(erreurDefisSaisie([defi('A', [mission(['c1', 'c2', 'c3', 'c4']), mission(['c5', 'c6', 'c7'])])], cartes)).toMatch(
      /au plus 6/,
    );
    expect(erreurDefisSaisie([defi('A', [mission([])])], cartes)).toMatch(/au moins une carte/);
    expect(erreurDefisSaisie([defi('A', [mission(['c1'])]), defi('B', [mission(['c1'])])], cartes)).toMatch(/une seule mission/);
    expect(erreurDefisSaisie([defi('A', [mission(['c1'], 'COMMANDES_SAISON', '')])], cartes)).toMatch(/1 à 1 000/);
    expect(erreurDefisSaisie([defi(' ', [mission(['c1'])])], cartes)).toMatch(/nom/);
    expect(erreurDefisSaisie([defi('A', [mission(['zz'])])], cartes)).toMatch(/collection/);
  });

  it('une carte prise par une autre mission n’est plus proposée', () => {
    const m1 = mission(['c1']);
    const m2 = mission(['c2']);
    const defis = [defi('A', [m1, m2])];
    expect([...cartesPrisesAilleurs(defis, m1.cle)]).toEqual(['c2']);
  });

  it('relit un défi enregistré', () => {
    const s = versSaisie({ nom: 'D', niveaux: [{ brique: 'MONTANT_DANS_UN_MATCH', seuil: 1500, carteIds: ['c1'] }] });
    expect(s.missions[0]).toMatchObject({ objectif: '15', carteIds: ['c1'] });
  });
});

describe('Paliers : le blason part avec les paliers (BUG-2026-091)', () => {
  it('envoie l’image du blason, et rien quand il n’y en a pas', () => {
    const corps = corpsPaliers([
      { eclairs: 300, nom: 'Mi-temps', blasonUrl: 'https://img.test/b.png', produits: [{ nom: 'Bière' }] },
      { eclairs: 500, nom: 'Prolongations', blasonUrl: null, produits: [{ nom: 'Frites' }] },
    ]);
    expect(corps.paliers[0]).toMatchObject({ blasonUrl: 'https://img.test/b.png' });
    expect(corps.paliers[1]).not.toHaveProperty('blasonUrl');
  });
});
