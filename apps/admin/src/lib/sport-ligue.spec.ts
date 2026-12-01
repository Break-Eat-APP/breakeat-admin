import { ligueDUnAutreSport, liguesProposees } from './sport-ligue';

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
