import { cheminSansSecret } from './chemin-sans-secret';

describe('cheminSansSecret', () => {
  it('masque le code du bon, le jeton Flaix, l’addition, la carte et le parrainage', () => {
    expect(cheminSansSecret('/api/v1/public/bons/aBcD2345efGh')).toBe('/api/v1/public/bons/•••');
    expect(cheminSansSecret('/api/v1/flaix/commandes/tok_123/bon')).toBe('/api/v1/flaix/commandes/•••/bon');
    expect(cheminSansSecret('/api/v1/public/order-splits/XYZ/claim')).toBe('/api/v1/public/order-splits/•••/claim');
    expect(cheminSansSecret('/api/v1/order-splits/XYZ/send')).toBe('/api/v1/order-splits/•••/send');
    expect(cheminSansSecret('/api/v1/rewards/operateur/carte/ABC123XYZ')).toBe('/api/v1/rewards/operateur/carte/•••');
    expect(cheminSansSecret('/api/v1/referral/PARRAIN1')).toBe('/api/v1/referral/•••');
  });

  it('retire la chaîne de requête', () => {
    expect(cheminSansSecret('/api/v1/orders?email=a@b.fr')).toBe('/api/v1/orders?…');
  });

  it('laisse les autres routes telles quelles', () => {
    expect(cheminSansSecret('/api/v1/orders/1b2c/bon')).toBe('/api/v1/orders/1b2c/bon');
    expect(cheminSansSecret('/api/v1/order-splits')).toBe('/api/v1/order-splits');
    expect(cheminSansSecret(undefined)).toBe('');
  });
});
