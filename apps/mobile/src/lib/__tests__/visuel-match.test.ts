import { afficheAMontrer } from '../visuel-match';

describe('afficheAMontrer — le blason d’abord pour un match de sport (29/11/2026)', () => {
  it('un match avec blason montre le blason, même s’il a une affiche', () => {
    expect(afficheAMontrer({ posterUrl: 'https://f/cover.png', opponentLogoUrl: 'https://b/rouen.png' })).toBeNull();
  });

  it('un concert (pas de blason) montre son affiche', () => {
    expect(afficheAMontrer({ posterUrl: ' https://f/cover.png ', opponentLogoUrl: null })).toBe('https://f/cover.png');
  });

  it('ni l’un ni l’autre : rien', () => {
    expect(afficheAMontrer({})).toBeNull();
    expect(afficheAMontrer({ posterUrl: '  ', opponentLogoUrl: '  ' })).toBeNull();
  });
});
