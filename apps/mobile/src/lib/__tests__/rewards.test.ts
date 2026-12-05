import { eclairsSignes, formaterEclairs, libelleMouvement, montrerEclairDuProfil } from '../rewards';

describe('rewards (affichage)', () => {
  it('sépare les milliers', () => {
    expect(formaterEclairs(0)).toBe('0');
    expect(formaterEclairs(148)).toBe('148');
    expect(formaterEclairs(1660)).toBe('1 660');
    expect(formaterEclairs(1234567)).toBe('1 234 567');
  });

  it('signe les mouvements', () => {
    expect(eclairsSignes(148)).toBe('+148');
    expect(eclairsSignes(-1200)).toBe('−1 200');
    expect(eclairsSignes(0)).toBe('0');
  });

  it('dit d’où viennent les Éclairs', () => {
    expect(libelleMouvement({ type: 'GAIN', numero: '1004', motif: null })).toBe('Gagnés sur ta commande n° 1004');
    expect(libelleMouvement({ type: 'ANNULATION', numero: '1004', motif: 'x' })).toBe(
      'Repris : remise annulée (commande n° 1004)',
    );
    expect(libelleMouvement({ type: 'CORRECTION', numero: null, motif: 'geste commercial' })).toBe(
      'Correction : geste commercial',
    );
  });

  it('ne montre l’éclair du profil qu’à un client connecté, quand un programme est ouvert', () => {
    expect(montrerEclairDuProfil(true, 1)).toBe(true);
    expect(montrerEclairDuProfil(true, 0)).toBe(false);
    expect(montrerEclairDuProfil(false, 3)).toBe(false);
    expect(montrerEclairDuProfil(true, null)).toBe(false);
  });
});
