import { classerParSport, filtrerBlasons, ligueDUnAutreSport, liguesProposees, sportDeLaLigue } from './sport-ligue';

describe('le sport et la ligue (audit Codex du 01/12/2026)', () => {
  it('une ligue connue d’un autre sport est à vider', () => {
    expect(ligueDUnAutreSport('Hockey sur glace', 'Ligue 1')).toBe(true);
    expect(ligueDUnAutreSport('Football', 'ligue 1')).toBe(false);
  });

  it('une ligue libre, ou aucun sport, ne se vide jamais', () => {
    expect(ligueDUnAutreSport('Football', 'Régional 1')).toBe(false);
    expect(ligueDUnAutreSport('', 'Ligue 1')).toBe(false);
  });

  it('propose les ligues du sport choisi', () => {
    expect(liguesProposees('Hockey sur glace')).toEqual(['Ligue Magnus', 'Division 1', 'Division 2']);
  });
});

describe('la bibliothèque des blasons, par sport et par niveau (01/12/2026)', () => {
  const blasons = [
    { nom: 'Gap', alias: ['Rapaces'], ligue: 'Ligue Magnus' },
    { nom: 'Lyon', alias: [], ligue: 'Ligue 1' },
    { nom: 'Le Mans FC', alias: [], ligue: 'Ligue 2' },
    { nom: 'Marseille', alias: ['OM'], ligue: 'ligue 1' },
    { nom: 'Cergy', alias: [], ligue: 'Division 1' },
    { nom: 'Inconnu', alias: [], ligue: null },
    { nom: 'Régional', alias: [], ligue: 'Régional 1' },
  ];

  it('classe les sports dans l’ordre, les ligues par niveau, le reste dans « Autres »', () => {
    expect(classerParSport(blasons)).toEqual([
      { sport: 'Football', nombre: 3, ligues: [{ ligue: 'Ligue 1', nombre: 2 }, { ligue: 'Ligue 2', nombre: 1 }] },
      { sport: 'Hockey sur glace', nombre: 2, ligues: [{ ligue: 'Ligue Magnus', nombre: 1 }, { ligue: 'Division 1', nombre: 1 }] },
      { sport: 'Autres', nombre: 2, ligues: [{ ligue: 'Régional 1', nombre: 1 }, { ligue: 'Sans ligue', nombre: 1 }] },
    ]);
  });

  it('filtre par sport, par ligue (sans casse) et par nom ou variante', () => {
    expect(filtrerBlasons(blasons, 'Football', '').map((b) => b.nom)).toEqual(['Lyon', 'Le Mans FC', 'Marseille']);
    expect(filtrerBlasons(blasons, 'Football', 'Ligue 1').map((b) => b.nom)).toEqual(['Lyon', 'Marseille']);
    expect(filtrerBlasons(blasons, 'Autres', 'Sans ligue').map((b) => b.nom)).toEqual(['Inconnu']);
    expect(filtrerBlasons(blasons, '', '', 'om').map((b) => b.nom)).toEqual(['Marseille']);
    expect(filtrerBlasons(blasons, '', '')).toHaveLength(7);
  });

  it('connaît les niveaux du hockey et la Ligue 3', () => {
    expect(sportDeLaLigue('Division 2')).toBe('Hockey sur glace');
    expect(sportDeLaLigue('Ligue 3')).toBe('Football');
    expect(sportDeLaLigue('Régional 1')).toBeNull();
  });
});
