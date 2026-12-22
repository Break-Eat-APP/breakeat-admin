import { dateLisible } from './lieu-d-essai';

describe('la date de passage en réel (22/12/2026)', () => {
  it('se lit à l’heure de Paris, été comme hiver', () => {
    expect(dateLisible('2026-12-22T23:00:00.000Z')).toBe('23/12/2026 à 00:00');
    expect(dateLisible('2027-06-01T06:30:00.000Z')).toBe('01/06/2027 à 08:30');
  });
});
