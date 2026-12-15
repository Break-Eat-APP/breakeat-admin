import {
  BRIQUES,
  avancementDefi,
  erreurDefis,
  valeurBrique,
  valeurRevente,
  type CommandeVolt,
} from './regles-volt-club';

const h = (heure: string) => new Date(`2026-12-12T${heure}:00+01:00`);
const match = (id: string, debut = h('20:00'), fin = h('22:30')) => ({ matchId: id, debutMatch: debut, finMatch: fin });
const cmd = (p: Partial<CommandeVolt> = {}): CommandeVolt => ({
  passeeLe: h('20:30'),
  montantCentimes: 1000,
  matchId: null,
  debutMatch: null,
  finMatch: null,
  ...p,
});

describe('VOLT CLUB — les briques (ADR-0027)', () => {
  const commandes: CommandeVolt[] = [
    cmd({ ...match('m1'), passeeLe: h('19:30'), montantCentimes: 800 }),
    cmd({ ...match('m1'), passeeLe: h('20:45'), montantCentimes: 1200 }),
    cmd({ ...match('m1'), passeeLe: h('21:15'), montantCentimes: 500 }),
    cmd({ ...match('m3'), passeeLe: h('20:10'), montantCentimes: 3000 }),
    cmd({ matchId: null, montantCentimes: 700 }),
  ];
  const matchs = [{ id: 'm1' }, { id: 'm2' }, { id: 'm3' }, { id: 'm4' }];

  it('compte les commandes, le montant, et le meilleur match', () => {
    expect(valeurBrique('COMMANDES_SAISON', commandes, matchs)).toBe(5);
    expect(valeurBrique('MONTANT_SAISON', commandes, matchs)).toBe(6200);
    expect(valeurBrique('COMMANDES_DANS_UN_MATCH', commandes, matchs)).toBe(3);
    expect(valeurBrique('MONTANT_DANS_UN_MATCH', commandes, matchs)).toBe(3000);
    expect(valeurBrique('MATCHS_AVEC_COMMANDE', commandes, matchs)).toBe(2);
  });

  it('avant le coup d’envoi, pendant le match', () => {
    expect(valeurBrique('COMMANDES_AVANT_COUP_ENVOI', commandes, matchs)).toBe(1);
    expect(valeurBrique('COMMANDES_PENDANT_MATCH', commandes, matchs)).toBe(3);
  });

  it('une série de matchs d’affilée, dans l’ordre des matchs du lieu', () => {
    expect(valeurBrique('SERIE_DE_MATCHS', commandes, matchs)).toBe(1);
    const suivis = [cmd(match('m2')), cmd(match('m3')), cmd(match('m4'))];
    expect(valeurBrique('SERIE_DE_MATCHS', suivis, matchs)).toBe(3);
  });

  it('aucune commande : zéro partout', () => {
    for (const b of Object.keys(BRIQUES) as (keyof typeof BRIQUES)[]) {
      expect(valeurBrique(b, [], matchs)).toBe(0);
    }
  });

  it('les libellés que lit le client', () => {
    expect(BRIQUES.COMMANDES_DANS_UN_MATCH.libelle(3)).toBe('Commande 3 fois pendant un même match');
    expect(BRIQUES.MONTANT_SAISON.libelle(5000)).toBe('Dépense 50 € dans la saison');
    expect(BRIQUES.MONTANT_DANS_UN_MATCH.libelle(1250)).toBe('Dépense 12,50 € pendant un même match');
    expect(BRIQUES.MATCHS_AVEC_COMMANDE.libelle(1)).toBe('Commande à 1 match de la saison');
    expect(BRIQUES.MATCHS_AVEC_COMMANDE.libelle(4)).toBe('Commande à 4 matchs de la saison');
    expect(BRIQUES.SERIE_DE_MATCHS.libelle(1)).toBe('Commande à 1 match');
    expect(BRIQUES.SERIE_DE_MATCHS.libelle(3)).toBe('Commande à 3 matchs d’affilée');
  });
});

describe('VOLT CLUB — les niveaux se gagnent dans l’ordre', () => {
  const trois = [cmd(match('m1')), cmd(match('m1')), cmd(match('m1'))];
  it('le défi du gardien : 3 commandes dans un match gagnent le niveau 1', () => {
    const r = avancementDefi(
      [
        { rang: 1, brique: 'COMMANDES_DANS_UN_MATCH', seuil: 3 },
        { rang: 2, brique: 'MATCHS_AVEC_COMMANDE', seuil: 3 },
      ],
      trois,
      [{ id: 'm1' }],
    );
    expect(r).toEqual({ gagnes: 1, valeurs: [3, 1] });
  });

  it('un niveau 2 atteint sans le 1 ne compte pas', () => {
    const r = avancementDefi(
      [
        { rang: 1, brique: 'MONTANT_SAISON', seuil: 100_00 },
        { rang: 2, brique: 'COMMANDES_SAISON', seuil: 2 },
      ],
      trois,
      [],
    );
    expect(r.gagnes).toBe(0);
  });
});

describe('VOLT CLUB — la saisie du club', () => {
  const cartes = new Set(['c1', 'c2', 'c3', 'c4', 'c5', 'c6']);
  const niveau = (carteIds: string[], brique = 'COMMANDES_DANS_UN_MATCH', seuil = 3) => ({ brique, seuil, carteIds });

  it('accepte un défi de 5 missions et 6 cartes, ou d’une mission qui donne les 6', () => {
    expect(
      erreurDefis(
        [
          {
            nom: 'Le défi du gardien',
            niveaux: [niveau(['c1', 'c2']), niveau(['c3']), niveau(['c4']), niveau(['c5']), niveau(['c6'])],
          },
        ],
        cartes,
      ),
    ).toBeNull();
    expect(erreurDefis([{ nom: 'Tout d’un coup', niveaux: [niveau(['c1', 'c2', 'c3', 'c4', 'c5', 'c6'])] }], cartes)).toBeNull();
  });

  it('accepte l’image https d’un défi (15/12/2026), refuse une adresse non https', () => {
    expect(
      erreurDefis([{ nom: 'Derby', imageUrl: 'https://images.exemple.fr/derby.jpg', niveaux: [niveau(['c1'])] }], cartes),
    ).toBeNull();
    expect(erreurDefis([{ nom: 'Derby', imageUrl: null, niveaux: [niveau(['c1'])] }], cartes)).toBeNull();
    expect(
      erreurDefis([{ nom: 'Derby', imageUrl: 'http://images.exemple.fr/derby.jpg', niveaux: [niveau(['c1'])] }], cartes),
    ).toMatch(/https/);
  });

  it('refuse plus de 6 cartes par défi, une carte donnée deux fois, une carte étrangère', () => {
    expect(
      erreurDefis([{ nom: 'D', niveaux: [niveau(['c1', 'c2', 'c3']), niveau(['c4', 'c5', 'c6', 'c7'])] }], new Set([...cartes, 'c7'])),
    ).toMatch(/au plus 6/);
    expect(
      erreurDefis([{ nom: 'A', niveaux: [niveau(['c1'])] }, { nom: 'B', niveaux: [niveau(['c1'])] }], cartes),
    ).toMatch(/une seule mission/);
    expect(erreurDefis([{ nom: 'A', niveaux: [niveau(['zz'])] }], cartes)).toMatch(/collection/);
  });

  it('refuse un défi sans nom, sans mission, à 6 missions, une brique inconnue, un seuil hors limites', () => {
    expect(erreurDefis([{ nom: ' ', niveaux: [niveau(['c1'])] }], cartes)).toMatch(/nom/);
    expect(erreurDefis([{ nom: 'A', niveaux: [] }], cartes)).toMatch(/1 à 5 missions/);
    expect(
      erreurDefis(
        [{ nom: 'A', niveaux: [niveau(['c1']), niveau(['c2']), niveau(['c3']), niveau(['c4']), niveau(['c5']), niveau(['c6'])] }],
        cartes,
      ),
    ).toMatch(/1 à 5 missions/);
    expect(erreurDefis([{ nom: 'A', niveaux: [niveau(['c1'], 'TIRAGE')] }], cartes)).toMatch(/inconnu/);
    expect(erreurDefis([{ nom: 'A', niveaux: [niveau(['c1'], 'MONTANT_SAISON', 50)] }], cartes)).toMatch(/hors limites/);
    expect(erreurDefis([{ nom: 'A', niveaux: [niveau(['c1'], 'COMMANDES_SAISON', 0)] }], cartes)).toMatch(/hors limites/);
  });
});

describe('VOLT CLUB — la revente', () => {
  it('rend la valeur fixée par le club pour la rareté', () => {
    const r = { commune: 20, rare: 60, legendaire: 0 };
    expect(valeurRevente(r, 'COMMUNE')).toBe(20);
    expect(valeurRevente(r, 'RARE')).toBe(60);
    expect(valeurRevente(r, 'LEGENDAIRE')).toBe(0);
  });
});
