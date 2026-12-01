import { adversaireDuNom, cleBlason, contradictionSportLigue, equipesDuNom, sportDeLaLigue, trouverBlason } from './blasons';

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

  describe('le sport et la ligue saisis pour le club (30/11/2026)', () => {
    const avecLens = [
      ...bibliotheque,
      { nom: 'RC Lens', alias: ['Lens'], logoUrl: 'https://x/lens.png', ligue: 'Ligue 1' },
      { nom: 'Club sans ligue', alias: ['Mystere'], logoUrl: 'https://x/mystere.png', ligue: null },
    ];

    it('jamais un club d’un autre sport : le FC Rouen en coupe au Mans n’a pas le blason des Dragons', () => {
      expect(trouverBlason('Rouen', avecLens, ['Le Mans FC'])).toBeNull();
      expect(trouverBlason('Rouen', avecLens, ['Stade inconnu'], { sport: 'Football' })).toBeNull();
      // Chez un club de hockey, les Dragons restent les Dragons.
      expect(trouverBlason('Rouen', avecLens, ['Gap'])).toBe('https://x/rouen.png');
    });

    it('la ligue saisie départage, même quand les noms ne disent rien', () => {
      expect(trouverBlason('Angers', avecLens, ['Stade inconnu'], { ligue: 'Ligue Magnus' })).toBe('https://x/ducs.png');
      expect(trouverBlason('Angers', avecLens, ['Stade inconnu'], { ligue: 'ligue 1' })).toBe('https://x/sco.png');
      // Le sport seul suffit aussi.
      expect(trouverBlason('Angers', avecLens, [], { sport: 'Hockey sur glace' })).toBe('https://x/ducs.png');
    });

    it('la ligue saisie passe avant celle que le nom laisse deviner', () => {
      // Le lieu s'appelle « Gap », mais le club a dit Ligue 1.
      expect(trouverBlason('Angers', avecLens, ['Gap'], { ligue: 'Ligue 1' })).toBe('https://x/sco.png');
    });

    it('une coupe entre deux ligues du même sport garde son blason', () => {
      // Un club de Ligue 2 reçoit Lens (Ligue 1) : même sport, blason posé.
      expect(trouverBlason('Lens', avecLens, [], { ligue: 'Ligue 2' })).toBe('https://x/lens.png');
      // Un club de hockey ne le reçoit jamais.
      expect(trouverBlason('Lens', avecLens, [], { ligue: 'Ligue Magnus' })).toBeNull();
    });

    it('un club de la liste sans ligue connue n’est pas écarté', () => {
      expect(trouverBlason('Mystere', avecLens, [], { sport: 'Football' })).toBe('https://x/mystere.png');
    });

    it('un sport et une ligue qui se contredisent : le sport gagne (audit Codex du 01/12/2026)', () => {
      expect(contradictionSportLigue('Hockey sur glace', 'Ligue 1')).toMatch(/ligue de football, pas de hockey/);
      expect(contradictionSportLigue('Football', 'Ligue 1')).toBeNull();
      expect(contradictionSportLigue('Football', 'Ligue des copains')).toBeNull();
      expect(contradictionSportLigue(null, 'Ligue 1')).toBeNull();
      // « Angers » en hockey, même si la ligue saisie dit Ligue 1 : les Ducs.
      expect(trouverBlason('Angers', avecLens, [], { sport: 'Hockey sur glace', ligue: 'Ligue 1' })).toBe('https://x/ducs.png');
    });

    it('le sport saisi passe avant la ligue DEVINÉE par l’hôte (audit Codex du 01/12/2026, 2e passe)', () => {
      const biblio = [
        { nom: 'Host', alias: [], logoUrl: 'https://x/host.png', ligue: 'Ligue 1' },
        { nom: 'Lens FC', alias: ['Lens'], logoUrl: 'https://x/foot.png', ligue: 'Ligue 1' },
        { nom: 'Lens Hockey', alias: ['Lens'], logoUrl: 'https://x/hockey.png', ligue: 'Ligue Magnus' },
      ];
      expect(trouverBlason('Lens', biblio, ['Host'], { sport: 'Hockey sur glace' })).toBe('https://x/hockey.png');
      // Sans sport saisi, la ligue devinée (Ligue 1) choisit toujours.
      expect(trouverBlason('Lens', biblio, ['Host'])).toBe('https://x/foot.png');
    });

    it('le sport d’une ligue connue, quelle que soit l’écriture', () => {
      expect(sportDeLaLigue('ligue magnus')).toBe('Hockey sur glace');
      expect(sportDeLaLigue('Ligue 1')).toBe('Football');
      expect(sportDeLaLigue('Ligue des copains')).toBeNull();
      expect(sportDeLaLigue(null)).toBeNull();
    });
  });

  it('la forme comparable ignore accents, casse et ponctuation', () => {
    expect(cleBlason('Dragons de Rouen !')).toBe('dragonsderouen');
    expect(cleBlason('Briançon')).toBe('briancon');
  });

  it('… et l’article du début (30/11/2026) : « Les Rapaces de Gap » = « Rapaces de Gap »', () => {
    expect(cleBlason('Les Rapaces de Gap')).toBe(cleBlason('Rapaces de Gap'));
    expect(cleBlason('Les Spartiates de Marseille')).toBe(cleBlason('Spartiates de Marseille'));
    expect(cleBlason('L’Olympique')).toBe('olympique');
    expect(cleBlason('Le Mans FC')).toBe(cleBlason('Le Mans FC'));
    // Seulement en tête : « Bourg-la-Reine » garde son « la ».
    expect(cleBlason('Bourg la Reine')).toBe('bourglareine');
  });
});

/**
 * LES VRAIS CAS DE BREAKEAT (Rémi, 30/11/2026) : « si je prends Marseille, tu
 * me fais apparaître l'OM au lieu des Spartiates ? » — avec les noms RÉELS des
 * lieux en production et la liste livrée (`outils/blasons`).
 */
describe('Marseille, Angers, Nice : le bon club, d’après l’hôte réel', () => {
  const bibliotheque = [
    { nom: 'Olympique de Marseille', alias: ['Marseille', 'OM'], logoUrl: 'https://x/om.png', ligue: 'Ligue 1' },
    { nom: 'Spartiates de Marseille', alias: ['Marseille', 'Spartiates', 'Marseille Hockey Club', 'MHC'], logoUrl: 'https://x/mhc.png', ligue: 'Ligue Magnus' },
    { nom: 'Angers SCO', alias: ['Angers', 'SCO Angers', 'SCO'], logoUrl: 'https://x/sco.png', ligue: 'Ligue 1' },
    { nom: 'Ducs d’Angers', alias: ['Angers'], logoUrl: 'https://x/ducs.png', ligue: 'Ligue Magnus' },
    { nom: 'OGC Nice', alias: ['Nice'], logoUrl: 'https://x/ogcn.png', ligue: 'Ligue 1' },
    { nom: 'Aigles de Nice', alias: ['Nice', 'Nice Hockey Élite'], logoUrl: 'https://x/aigles.png', ligue: 'Ligue Magnus' },
    { nom: 'Rapaces de Gap', alias: ['Gap', 'Rapaces'], logoUrl: 'https://x/gap.png', ligue: 'Ligue Magnus' },
    { nom: 'Le Mans FC', alias: ['Le Mans', 'Lemans FC'], logoUrl: 'https://x/lemans.png', ligue: 'Ligue 1' },
  ];
  /** Comme le serveur : l'hôte lu dans le nom, puis le club, puis le lieu. */
  const blasonDuMatch = (nomDuMatch: string, club: string, lieu: string) => {
    const equipes = equipesDuNom(nomDuMatch, [lieu, club]);
    return trouverBlason(equipes?.adversaire, bibliotheque, [equipes?.hote, club, lieu]);
  };

  it('aux Spartiates : Angers, Nice → les clubs de hockey', () => {
    const s = (nom: string) => blasonDuMatch(nom, 'Les Spartiates de Marseille', 'Le Palais des Sports de Marseille');
    expect(s('Spartiates vs Angers')).toBe('https://x/ducs.png');
    expect(s('Marseille - Nice')).toBe('https://x/aigles.png');
    expect(s('Les Spartiates contre Angers')).toBe('https://x/ducs.png');
  });

  it('chez les Rapaces : « Marseille » → les Spartiates, jamais l’OM', () => {
    const g = (nom: string) => blasonDuMatch(nom, 'Les Rapaces de Gap', 'Les Rapaces de Gap');
    expect(g('Gap vs Marseille')).toBe('https://x/mhc.png');
    expect(g('Rapaces vs Marseille')).toBe('https://x/mhc.png');
    expect(g('Les Rapaces de Gap - Angers')).toBe('https://x/ducs.png');
  });

  it('au Mans : « Marseille » → l’OM, « Angers » → le SCO', () => {
    const m = (nom: string) => blasonDuMatch(nom, 'Le Mans FC', 'Le Mans FC');
    expect(m('Le Mans FC vs Marseille')).toBe('https://x/om.png');
    expect(m('Le Mans vs Angers')).toBe('https://x/sco.png');
  });
});
