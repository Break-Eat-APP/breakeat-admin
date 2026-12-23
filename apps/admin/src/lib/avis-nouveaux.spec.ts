import {
  compterNouveaux,
  estNouveau,
  phraseNouveaux,
  plusRecent,
  texteDePastille,
} from './avis-nouveaux';

const notes = [
  { createdAt: '2026-12-16T20:00:00.000Z' },
  { createdAt: '2026-12-18T21:00:00.000Z' },
  { createdAt: '2026-12-20T19:30:00.000Z' },
];

describe('avis nouveaux d’un club', () => {
  it('un club qui n’a jamais ouvert ses avis les voit tous comme nouveaux', () => {
    expect(compterNouveaux(notes, null)).toBe(3);
    expect(estNouveau(notes[0], null)).toBe(true);
  });

  it('compte seulement ce qui est arrivé après la dernière visite', () => {
    expect(compterNouveaux(notes, '2026-12-18T21:00:00.000Z')).toBe(1);
    expect(compterNouveaux(notes, '2026-12-20T19:30:00.000Z')).toBe(0);
  });

  it('retient le plus récent des avis', () => {
    expect(plusRecent(notes)).toBe('2026-12-20T19:30:00.000Z');
    expect(plusRecent([])).toBeNull();
  });

  it('la pastille : rien à zéro, 99+ au-delà', () => {
    expect(texteDePastille(0)).toBe('');
    expect(texteDePastille(7)).toBe('7');
    expect(texteDePastille(150)).toBe('99+');
  });

  it('la phrase du tableau de bord', () => {
    expect(phraseNouveaux(1)).toBe('1 nouvel avis client');
    expect(phraseNouveaux(7)).toBe('7 nouveaux avis clients');
  });
});
