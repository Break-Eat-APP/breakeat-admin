import { adresseSection, lireSection, SECTIONS_MODULE } from './module-rewards';

describe('module VOLT CLUB · Rewards', () => {
  it('ouvre Rewards par défaut', () => {
    expect(lireSection('')).toBe('rewards');
    expect(lireSection('?autre=1')).toBe('rewards');
  });

  it('ouvre la section demandée par l’adresse', () => {
    expect(lireSection('?section=cartes')).toBe('cartes');
    expect(lireSection('?section=volt-club')).toBe('volt-club');
    expect(lireSection('section=rewards')).toBe('rewards');
  });

  it('ignore une section inconnue ou une clé héritée', () => {
    expect(lireSection('?section=paliers')).toBe('rewards');
    expect(lireSection('?section=constructor')).toBe('rewards');
  });

  it('écrit une adresse qui se relit en la même section', () => {
    for (const s of SECTIONS_MODULE) {
      const adresse = adresseSection(s.id);
      expect(lireSection(adresse.includes('?') ? adresse.slice(adresse.indexOf('?')) : '')).toBe(s.id);
    }
    expect(adresseSection('rewards')).toBe('/rewards');
  });

  it('a trois sections, dans l’ordre voulu', () => {
    expect(SECTIONS_MODULE.map((s) => s.libelle)).toEqual(['Rewards', 'Collection des cartes', 'Configuration VOLT CLUB']);
  });
});
