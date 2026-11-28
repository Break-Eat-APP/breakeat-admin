import { adversaireDuNom, cleBlason, trouverBlason } from './blasons';

describe('l’adversaire lu dans le nom du match (29/11/2026)', () => {
  it('lit les séparateurs courants', () => {
    expect(adversaireDuNom('Gap vs Rouen')).toBe('Rouen');
    expect(adversaireDuNom('Gap VS. Rouen')).toBe('Rouen');
    expect(adversaireDuNom('Gap – Rouen')).toBe('Rouen');
    expect(adversaireDuNom('Gap - Rouen')).toBe('Rouen');
    expect(adversaireDuNom('Gap contre Rouen')).toBe('Rouen');
  });

  it('reconnaît l’hôte, même nommé en second', () => {
    expect(adversaireDuNom('Rouen vs Gap', ['Les Rapaces de Gap'])).toBe('Rouen');
    expect(adversaireDuNom('Gap vs Rouen', ['Les Rapaces de Gap'])).toBe('Rouen');
  });

  it('un nom composé n’est pas un match', () => {
    expect(adversaireDuNom('Saint-Étienne')).toBeNull();
    expect(adversaireDuNom('U2')).toBeNull();
    expect(adversaireDuNom('Disney en Concert')).toBeNull();
  });
});

describe('le blason trouvé dans la bibliothèque', () => {
  const bibliotheque = [
    { nom: 'Rouen', alias: ['Dragons de Rouen'], logoUrl: 'https://cdn.example.com/rouen.png' },
    { nom: 'Briançon', alias: [], logoUrl: 'https://cdn.example.com/briancon.png' },
  ];

  it('par le nom ou une variante, sans tenir compte des accents ni de la casse', () => {
    expect(trouverBlason('rouen', bibliotheque)).toBe('https://cdn.example.com/rouen.png');
    expect(trouverBlason('Dragons de Rouen', bibliotheque)).toBe('https://cdn.example.com/rouen.png');
    expect(trouverBlason('BRIANCON', bibliotheque)).toBe('https://cdn.example.com/briancon.png');
  });

  it('un club inconnu : rien', () => {
    expect(trouverBlason('Grenoble', bibliotheque)).toBeNull();
    expect(trouverBlason(null, bibliotheque)).toBeNull();
  });

  it('la forme comparable ignore accents, casse et ponctuation', () => {
    expect(cleBlason('Dragons de Rouen !')).toBe('dragonsderouen');
    expect(cleBlason('Briançon')).toBe('briancon');
  });
});
