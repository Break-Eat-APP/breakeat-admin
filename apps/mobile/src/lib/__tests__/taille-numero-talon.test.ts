/**
 * LE NUMÉRO DU TALON SE LIT (04/12/2026, BUG-2026-081) : iOS rétrécissait
 * « 1003 » à 8 points avec `adjustsFontSizeToFit`.
 */
import { tailleNumeroTalon } from '../taille-numero-talon';

describe('taille du numéro du talon', () => {
  it('4 chiffres gardent la taille pleine dans le talon en cours', () => {
    expect(tailleNumeroTalon('1003', 100, 40)).toBe(40);
  });

  it('un numéro plus long rétrécit juste assez pour tenir', () => {
    const taille = tailleNumeroTalon('100345', 100, 40);
    expect(taille).toBeLessThan(40);
    expect(taille * 0.55 * 6).toBeLessThanOrEqual(100);
  });

  it('jamais en dessous de 14 points, même très long', () => {
    expect(tailleNumeroTalon('1234567890123', 70, 30)).toBe(14);
  });

  it('le talon terminé et le morceau arraché gardent 30 points pour 4 chiffres', () => {
    expect(tailleNumeroTalon('1003', 84, 30)).toBe(30);
    expect(tailleNumeroTalon('1003', 70, 30)).toBe(30);
  });
});
