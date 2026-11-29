import { adversaireDuNom, cleBlason, equipesDuNom, trouverBlason } from './blasons';

describe('l’adversaire lu dans le nom du match (29/11/2026)', () => {
  it('lit les séparateurs courants', () => {
    expect(adversaireDuNom('Gap vs Rouen')).toBe('Rouen');
    expect(adversaireDuNom('Gap VS. Rouen')).toBe('Rouen');
    expect(adversaireDuNom('Gap – Rouen')).toBe('Rouen');
    expect(adversaireDuNom('Gap - Rouen')).toBe('Rouen');
    expect(adversaireDuNom('Gap contre Rouen')).toBe('Rouen');
  });

  it('reconnaît l’hôte, même nommé en second', () => {
    expect(equipesDuNom('Rouen vs Gap', ['Les Rapaces de Gap'])).toEqual({ hote: 'Gap', adversaire: 'Rouen' });
    expect(equipesDuNom('Gap vs Rouen', ['Les Rapaces de Gap'])).toEqual({ hote: 'Gap', adversaire: 'Rouen' });
  });

  it('un nom composé n’est pas un match', () => {
    expect(adversaireDuNom('Saint-Étienne')).toBeNull();
    expect(adversaireDuNom('U2')).toBeNull();
    expect(adversaireDuNom('Disney en Concert')).toBeNull();
  });
});

describe('le blason trouvé dans la bibliothèque', () => {
  const bibliotheque = [
    { nom: 'Dragons de Rouen', alias: ['Rouen'], logoUrl: 'https://x/rouen.png', ligue: 'Ligue Magnus' },
    { nom: 'Diables rouges de Briançon', alias: ['Briançon'], logoUrl: 'https://x/briancon.png', ligue: 'Ligue Magnus' },
    { nom: 'Rapaces de Gap', alias: ['Gap'], logoUrl: 'https://x/gap.png', ligue: 'Ligue Magnus' },
    { nom: 'Ducs d’Angers', alias: ['Angers'], logoUrl: 'https://x/ducs.png', ligue: 'Ligue Magnus' },
    { nom: 'Angers SCO', alias: ['Angers', 'SCO'], logoUrl: 'https://x/sco.png', ligue: 'Ligue 1' },
    { nom: 'Le Mans FC', alias: ['Le Mans', 'Lemans FC'], logoUrl: 'https://x/lemans.png', ligue: 'Ligue 1' },
  ];

  it('par le nom ou une variante, sans tenir compte des accents ni de la casse', () => {
    expect(trouverBlason('rouen', bibliotheque)).toBe('https://x/rouen.png');
    expect(trouverBlason('Dragons de Rouen', bibliotheque)).toBe('https://x/rouen.png');
    expect(trouverBlason('BRIANCON', bibliotheque)).toBe('https://x/briancon.png');
  });

  it('un nom présent dans deux ligues se départage par la ligue de l’hôte', () => {
    expect(trouverBlason('Angers', bibliotheque, ['Gap'])).toBe('https://x/ducs.png');
    expect(trouverBlason('Angers', bibliotheque, ['Lemans FC'])).toBe('https://x/sco.png');
    // L'hôte n'est pas dans le nom, mais le club l'est.
    expect(trouverBlason('Angers', bibliotheque, ['Stade Marie-Marvingt', 'Le Mans FC'])).toBe('https://x/sco.png');
  });

  it('toujours ambigu : on ne devine pas', () => {
    expect(trouverBlason('Angers', bibliotheque)).toBeNull();
    expect(trouverBlason('Angers', bibliotheque, ['Inconnu'])).toBeNull();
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
