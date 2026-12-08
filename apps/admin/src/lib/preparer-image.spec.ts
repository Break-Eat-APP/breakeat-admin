import { RATIO_PHOTO, cadrage, cadreUtile, retirerLeFond, tailleDeSortie, zoneGardee } from './preparer-image';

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

  it('la photo d’un joueur VOLT CLUB est recadrée en hauteur, au format carte (3:4)', () => {
    expect(zoneGardee('joueur-volt', 1000, 1000)).toEqual({ x: 125, y: 0, largeur: 750, hauteur: 1000 });
    expect(zoneGardee('joueur-volt', 600, 1200, 0)).toEqual({ x: 0, y: 0, largeur: 600, hauteur: 800 });
  });

  it('la sortie est réduite au plus grand côté, jamais agrandie', () => {
    expect(tailleDeSortie(4000, 2500, 1600)).toEqual({ largeur: 1600, hauteur: 1000 });
    expect(tailleDeSortie(300, 300, 512)).toEqual({ largeur: 300, hauteur: 300 });
    expect(tailleDeSortie(1024, 2048, 512)).toEqual({ largeur: 256, hauteur: 512 });
  });
});

describe('retirer le fond uni d’un logo (30/11/2026)', () => {
  /** 10 × 10 : fond blanc, un anneau rouge de 3 à 6, un cœur BLANC en 4-5. */
  function logo(fond: [number, number, number] = [255, 255, 255]) {
    const l = 10;
    const px = new Uint8ClampedArray(l * l * 4);
    for (let y = 0; y < l; y += 1) {
      for (let x = 0; x < l; x += 1) {
        const i = (y * l + x) * 4;
        const anneau = x >= 3 && x <= 6 && y >= 3 && y <= 6;
        const coeur = x >= 4 && x <= 5 && y >= 4 && y <= 5;
        const [r, g, b] = anneau && !coeur ? [220, 20, 20] : coeur ? [255, 255, 255] : fond;
        px.set([r, g, b, 255], i);
      }
    }
    return px;
  }
  const alpha = (px: Uint8ClampedArray, x: number, y: number) => px[(y * 10 + x) * 4 + 3];

  it('efface le fond relié au bord, garde le blanc À L’INTÉRIEUR du logo', () => {
    const px = logo();
    expect(retirerLeFond(px, 10, 10)).toBe(true);
    expect(alpha(px, 0, 0)).toBe(0);
    expect(alpha(px, 9, 9)).toBe(0);
    expect(alpha(px, 2, 5)).toBe(0);
    expect(alpha(px, 3, 3)).toBe(255);
    expect(alpha(px, 4, 4)).toBe(255);
    expect(cadreUtile(px, 10, 10)).toEqual({ x: 3, y: 3, largeur: 4, hauteur: 4 });
  });

  it('un fond uni d’une autre couleur part aussi', () => {
    const px = logo([20, 40, 90]);
    expect(retirerLeFond(px, 10, 10)).toBe(true);
    expect(alpha(px, 0, 0)).toBe(0);
    expect(alpha(px, 4, 4)).toBe(255);
  });

  it('un bord bariolé (une photo) : on ne touche à rien', () => {
    const px = logo();
    for (let x = 0; x < 10; x += 1) px.set([(x * 53) % 256, (x * 97) % 256, (x * 31) % 256, 255], x * 4);
    for (let y = 0; y < 10; y += 1) px.set([(y * 71) % 256, (y * 13) % 256, (y * 151) % 256, 255], (y * 10) * 4);
    const avant = px.slice();
    expect(retirerLeFond(px, 10, 10)).toBe(false);
    expect(px).toEqual(avant);
  });

  it('déjà transparent : rien à faire', () => {
    const px = logo();
    for (let i = 0; i < 100; i += 1) {
      const x = i % 10;
      const y = Math.floor(i / 10);
      if (x < 3 || x > 6 || y < 3 || y > 6) px[i * 4 + 3] = 0;
    }
    expect(retirerLeFond(px, 10, 10)).toBe(false);
  });

  it('une image vide n’a pas de cadre utile', () => {
    expect(cadreUtile(new Uint8ClampedArray(16), 2, 2)).toBeNull();
  });
});
