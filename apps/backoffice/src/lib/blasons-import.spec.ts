import { lireListeBlasons } from './blasons-import';

describe('lireListeBlasons — une ligue en un collage (29/11/2026)', () => {
  it('lit ligue, nom, variantes et logo ; ignore les lignes vides et les commentaires', () => {
    const { clubs, erreurs } = lireListeBlasons(
      [
        '# Ligue 1 2026-2027',
        '',
        'Ligue 1 ; Le Mans FC ; Le Mans, Lemans FC ; https://x/le-mans.png',
        'Ligue Magnus ; Rapaces de Gap ; Gap ; https://x/gap.png',
      ].join('\n'),
    );
    expect(erreurs).toEqual([]);
    expect(clubs).toEqual([
      { ligue: 'Ligue 1', nom: 'Le Mans FC', alias: ['Le Mans', 'Lemans FC'], logoUrl: 'https://x/le-mans.png' },
      { ligue: 'Ligue Magnus', nom: 'Rapaces de Gap', alias: ['Gap'], logoUrl: 'https://x/gap.png' },
    ]);
  });

  it('une ligne mal formée est signalée avec son numéro, les autres passent', () => {
    const { clubs, erreurs } = lireListeBlasons(
      ['Ligue 1 ; Le Mans FC ; ; https://x/a.png', 'Ligue 1 ; Lyon ; http://x/l.png', 'Ligue 1 ; Lens ; ; http://x/l.png'].join('\n'),
    );
    expect(clubs).toHaveLength(1);
    expect(clubs[0].alias).toEqual([]);
    expect(erreurs[0]).toMatch(/^Ligne 2 : il faut 4 champs/);
    expect(erreurs[1]).toMatch(/^Ligne 3 \(Lens\) : .*https/);
  });
});

describe('la liste livrée (outils/blasons)', () => {
  it('se lit en 30 clubs, sans erreur : 18 de Ligue 1, 12 de Ligue Magnus', () => {
    const fs = require('fs') as typeof import('fs');
    const path = require('path') as typeof import('path');
    const texte = fs.readFileSync(
      path.join(__dirname, '../../../../outils/blasons/ligue1-2026-2027-et-ligue-magnus-2025-2026.txt'),
      'utf8',
    );
    const { clubs, erreurs } = lireListeBlasons(texte);
    expect(erreurs).toEqual([]);
    expect(clubs.filter((c) => c.ligue === 'Ligue 1')).toHaveLength(18);
    expect(clubs.filter((c) => c.ligue === 'Ligue Magnus')).toHaveLength(12);
    expect(new Set(clubs.map((c) => c.nom)).size).toBe(30);
  });
});
