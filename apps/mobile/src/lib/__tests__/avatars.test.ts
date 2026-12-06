import { AVATARS, avatarParId, avatarVerrouille, lireAnneeNaissance } from '../avatars';

describe('avatars (06/12/2026)', () => {
  it('18 avatars, 12 au choix et 6 à débloquer, identifiants uniques', () => {
    expect(AVATARS).toHaveLength(18);
    expect(AVATARS.filter((a) => !a.aDebloquer)).toHaveLength(12);
    expect(new Set(AVATARS.map((a) => a.id)).size).toBe(18);
  });

  it('un avatar à cadenas s’ouvre une fois gagné (exploits)', () => {
    const chef = AVATARS.find((a) => a.id === 'chef-breakeat')!;
    const frites = AVATARS.find((a) => a.id === 'frites')!;
    expect(avatarVerrouille(chef, [])).toBe(true);
    expect(avatarVerrouille(chef, undefined)).toBe(true);
    expect(avatarVerrouille(chef, ['chef-breakeat'])).toBe(false);
    expect(avatarVerrouille(frites, [])).toBe(false);
  });

  it('un identifiant vide ou inconnu rend null : les initiales s’affichent', () => {
    expect(avatarParId('frites')?.libelle).toBe('Frites');
    expect(avatarParId(null)).toBeNull();
    expect(avatarParId('')).toBeNull();
    expect(avatarParId('pirate')).toBeNull();
  });

  it('lit l’année de naissance tapée', () => {
    const maintenant = new Date('2026-12-06T12:00:00Z');
    expect(lireAnneeNaissance('1994', maintenant)).toBe(1994);
    expect(lireAnneeNaissance(' ', maintenant)).toBeNull();
    expect(lireAnneeNaissance('94', maintenant)).toBeUndefined();
    expect(lireAnneeNaissance('2027', maintenant)).toBeUndefined();
    expect(lireAnneeNaissance('1899', maintenant)).toBeUndefined();
  });
});
