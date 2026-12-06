import { cheminQr, matriceQr } from '../qr';

describe('le QR code d’une récompense', () => {
  const adresse = 'https://breakeat-operator.vercel.app/r?u=11111111-2222-4333-8444-555555555555&t=60000000&s=abcdefghijklmnopqrstuv';

  it('encode l’adresse dans une matrice carrée, avec ses trois repères', () => {
    const m = matriceQr(adresse);
    expect(m.length).toBeGreaterThanOrEqual(21);
    expect(m.every((l) => l.length === m.length)).toBe(true);
    // Les repères de position : un carré plein 7 × 7 bordé, en haut à gauche, en haut à droite, en bas à gauche.
    for (const [l, c] of [[0, 0], [0, m.length - 7], [m.length - 7, 0]]) {
      expect(m[l][c]).toBe(true);
      expect(m[l + 3][c + 3]).toBe(true);
      expect(m[l + 1][c + 1]).toBe(false);
    }
  });

  it('change quand l’adresse change (le QR code tourne)', () => {
    expect(matriceQr(adresse)).not.toEqual(matriceQr(adresse.replace('t=60000000', 't=60000001')));
  });

  it('dessine un module noir par rectangle, les voisins fusionnés, décalé de la marge', () => {
    expect(cheminQr([[true, true, false], [false, false, true]], 2)).toBe('M2 2h2v1h-2zM4 3h1v1h-1z');
    expect(cheminQr([[false]], 2)).toBe('');
  });
});
