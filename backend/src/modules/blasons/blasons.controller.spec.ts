import { GUARDS_METADATA } from '@nestjs/common/constants';
import { BlasonsController } from './blasons.controller';
import { ROLES_KEY } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { GlobalRole } from '../../common/enums/role.enum';

/** La bibliothèque sert TOUS les clubs : réservée au SUPER_ADMIN (29/11/2026). */
describe('BlasonsController — réservé au SUPER_ADMIN', () => {
  it('porte les gardes et le rôle sur toute la classe', () => {
    expect(Reflect.getMetadata(ROLES_KEY, BlasonsController)).toEqual([GlobalRole.SUPER_ADMIN]);
    const gardes = Reflect.getMetadata(GUARDS_METADATA, BlasonsController);
    expect(gardes).toContain(JwtAuthGuard);
    expect(gardes).toContain(RolesGuard);
  });
});
