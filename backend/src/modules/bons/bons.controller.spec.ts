import { BonsController } from './bons.controller';

/**
 * La page publique ne se garde nulle part (audit du 22/12/2026) : le code de
 * l'adresse est un droit d'accès, et l'état change toutes les minutes.
 */
describe('BonsController — en-tête de cache', () => {
  it('GET public/bons/:code porte « private, no-store »', () => {
    const entetes = Reflect.getMetadata('__headers__', BonsController.prototype.lire) as
      | Array<{ name: string; value: string }>
      | undefined;
    expect(entetes).toEqual([{ name: 'Cache-Control', value: 'private, no-store' }]);
  });
});
