import { RATIO_PHOTO, cadrage, tailleDeSortie, zoneGardee } from './preparer-image';

describe('préparer une image avant de la déposer (30/11/2026)', () => {
  it('une photo carrée est recadrée en largeur, centrée par défaut', () => {
    expect(cadrage(1000, 1000, RATIO_PHOTO)).toEqual({ x: 0, y: 188, largeur: 1000, hauteur: 625 });
  });

  it('la fenêtre glisse en haut ou en bas', () => {
    expect(cadrage(1000, 1000, RATIO_PHOTO, 0).y).toBe(0);
    expect(cadrage(1000, 1000, RATIO_PHOTO, 1).y).toBe(375);
    // Bornée : pas de dépassement.
    expect(cadrage(1000, 1000, RATIO_PHOTO, 7).y).toBe(375);
  });

  it('une photo trop large perd ses côtés', () => {
    expect(cadrage(3000, 1000, RATIO_PHOTO)).toEqual({ x: 700, y: 0, largeur: 1600, hauteur: 1000 });
  });

  it('une photo déjà au format reste entière', () => {
    expect(cadrage(1600, 1000, RATIO_PHOTO)).toEqual({ x: 0, y: 0, largeur: 1600, hauteur: 1000 });
  });

  it('le logo n’est jamais recadré', () => {
    expect(zoneGardee('logo-club', 300, 800)).toEqual({ x: 0, y: 0, largeur: 300, hauteur: 800 });
    expect(zoneGardee('photo-lieu', 1000, 1000).hauteur).toBe(625);
  });

  it('la sortie est réduite au plus grand côté, jamais agrandie', () => {
    expect(tailleDeSortie(4000, 2500, 1600)).toEqual({ largeur: 1600, hauteur: 1000 });
    expect(tailleDeSortie(300, 300, 512)).toEqual({ largeur: 300, hauteur: 300 });
    expect(tailleDeSortie(1024, 2048, 512)).toEqual({ largeur: 256, hauteur: 512 });
  });
});
