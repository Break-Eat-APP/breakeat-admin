import {
  avancementFrise,
  codeLisible,
  eclairsSignes,
  formaterEclairs,
  iconeProduit,
  libelleMouvement,
  montrerEclairDuProfil,
  tempsRestant,
} from '../rewards';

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
    expect(libelleMouvement({ type: 'DEPENSE', numero: null, motif: 'Soda' })).toBe('Récompense : Soda');
    expect(libelleMouvement({ type: 'REVENTE_CARTE', numero: null, motif: 'Léo Martin' })).toBe('Carte revendue : Léo Martin');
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

  it('avance la frise palier par palier, à égale distance', () => {
    const seuils = [200, 300, 400, 500, 1000];
    expect(avancementFrise(seuils, 0)).toBe(0);
    expect(avancementFrise(seuils, 100)).toBeCloseTo(0.1);
    expect(avancementFrise(seuils, 200)).toBeCloseTo(0.2);
    expect(avancementFrise(seuils, 750)).toBeCloseTo(0.9);
    expect(avancementFrise(seuils, 5000)).toBe(1);
    expect(avancementFrise([], 300)).toBe(0);
  });

  it('dit le temps qu’il reste et coupe le code de secours en deux', () => {
    const t0 = Date.parse('2026-12-06T12:00:00Z');
    expect(tempsRestant('2026-12-06T12:14:05Z', t0)).toBe('14:05');
    expect(tempsRestant('2026-12-06T11:00:00Z', t0)).toBe('0:00');
    expect(codeLisible('K7MQ2P')).toBe('K7M Q2P');
  });

  it('choisit une icône d’après le nom du produit', () => {
    expect(iconeProduit('Café')).toBe('cafe');
    expect(iconeProduit('Bière pression')).toBe('beer');
    expect(iconeProduit('Coca 33 cl')).toBe('water');
    expect(iconeProduit('Hot-dog')).toBe('fast-food');
    expect(iconeProduit('Gaufre')).toBe('ice-cream');
    expect(iconeProduit('Menu')).toBe('restaurant');
    expect(iconeProduit('Écharpe du club')).toBe('gift');
  });
});
