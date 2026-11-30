import { extraireCompetition, nettoyerCompetition, LONGUEUR_MAX_COMPETITION } from './competition';
import { equipesDuNom } from './blasons';

describe('la compétition lue dans le nom du match (30/11/2026)', () => {
  it('à la fin, après un tiret ou entre parenthèses', () => {
    expect(extraireCompetition('Le Mans FC vs Lens - Coupe de France')).toEqual({
      nom: 'Le Mans FC vs Lens',
      competition: 'Coupe de France',
    });
    expect(extraireCompetition('Le Mans FC vs Lens (Ligue Europa)')).toEqual({
      nom: 'Le Mans FC vs Lens',
      competition: 'Ligue Europa',
    });
    expect(extraireCompetition('Gap vs Rouen | Ligue Magnus')).toEqual({ nom: 'Gap vs Rouen', competition: 'Ligue Magnus' });
  });

  it('au début, suivie de deux-points ou d’un tiret', () => {
    expect(extraireCompetition('Coupe de France : Le Mans FC vs Lens')).toEqual({
      nom: 'Le Mans FC vs Lens',
      competition: 'Coupe de France',
    });
  });

  it('garde le complément, l’écriture du club, et sans accent', () => {
    expect(extraireCompetition('Le Mans FC vs Lens - Coupe de France 8e de finale').competition).toBe(
      'Coupe de France 8e de finale',
    );
    expect(extraireCompetition('Le Mans FC vs Lens - coupe de france').competition).toBe('coupe de france');
    expect(extraireCompetition('Le Mans FC vs PSG - Trophee des Champions').competition).toBe('Trophee des Champions');
    // La plus longue gagne.
    expect(extraireCompetition('Le Mans FC vs Lyon - Ligue Europa Conférence').competition).toBe('Ligue Europa Conférence');
  });

  it('un morceau inconnu après un tiret est une équipe, pas une compétition', () => {
    expect(extraireCompetition('Le Mans - Lens')).toEqual({ nom: 'Le Mans - Lens', competition: null });
    expect(extraireCompetition('Disney en Concert')).toEqual({ nom: 'Disney en Concert', competition: null });
    // « Ligue 1 » seul au milieu d'un mot ne compte pas.
    expect(extraireCompetition('Le Mans vs Ligue 12 étoiles').competition).toBeNull();
  });

  it('n’avale jamais l’adversaire derrière la compétition (audit Codex du 30/11/2026)', () => {
    // Deux séparateurs : on ne devine pas — le nom reste entier, l'équipe aussi.
    expect(extraireCompetition('Le Mans FC - Coupe de France - Lens')).toEqual({
      nom: 'Le Mans FC - Coupe de France - Lens',
      competition: null,
    });
    expect(extraireCompetition('Coupe de France - Le Mans FC - Lens')).toEqual({
      nom: 'Le Mans FC - Lens',
      competition: 'Coupe de France',
    });
    expect(extraireCompetition('Le Mans FC - Coupe de France vs Lens').competition).toBeNull();
    expect(extraireCompetition('Ligue 1 | Gap vs Lens').competition).toBe('Ligue 1');
    // Le complément sans séparateur reste permis.
    expect(extraireCompetition('Gap vs Rouen (Ligue Magnus, 2e journée)').competition).toBe('Ligue Magnus, 2e journée');
  });

  it('l’adversaire et le blason se retrouvent : le tiret de la compétition ne coupe plus le nom', () => {
    expect(equipesDuNom('Le Mans FC vs Lens - Coupe de France', ['Le Mans FC'])).toEqual({
      hote: 'Le Mans FC',
      adversaire: 'Lens',
    });
    expect(equipesDuNom('Coupe de France : Gap - Angers', ['Les Rapaces de Gap'])?.adversaire).toBe('Angers');
  });

  it('nettoyée : espaces, et une seule ligne', () => {
    expect(nettoyerCompetition('  Coupe   de France ')).toBe('Coupe de France');
    expect(nettoyerCompetition('   ')).toBeNull();
    expect(nettoyerCompetition('x'.repeat(80))).toHaveLength(LONGUEUR_MAX_COMPETITION);
  });
});
