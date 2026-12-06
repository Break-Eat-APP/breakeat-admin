import { anneeNaissancePlausible, avatarADebloquer, avatarChoisissable, AVATARS_A_DEBLOQUER, AVATARS_DE_BASE } from './avatars';

describe('avatars du client (06/12/2026)', () => {
  it('12 de base au choix, 6 à débloquer refusés', () => {
    expect(AVATARS_DE_BASE).toHaveLength(12);
    expect(AVATARS_A_DEBLOQUER).toHaveLength(6);
    expect(avatarChoisissable('frites')).toBe(true);
    expect(avatarChoisissable('vip-breakeat')).toBe(false);
    expect(avatarADebloquer('vip-breakeat')).toBe(true);
    expect(avatarChoisissable('pirate')).toBe(false);
  });

  it('une année de naissance plausible : 1900 à l’année en cours', () => {
    const maintenant = new Date('2026-12-06T12:00:00Z');
    expect(anneeNaissancePlausible(1994, maintenant)).toBe(true);
    expect(anneeNaissancePlausible(2026, maintenant)).toBe(true);
    expect(anneeNaissancePlausible(2027, maintenant)).toBe(false);
    expect(anneeNaissancePlausible(1899, maintenant)).toBe(false);
    expect(anneeNaissancePlausible(1994.5, maintenant)).toBe(false);
  });
});
