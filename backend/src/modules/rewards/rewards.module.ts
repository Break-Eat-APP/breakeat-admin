import { Module } from '@nestjs/common';
import { RewardsService } from './rewards.service';
import { RecompensesService } from './recompenses.service';
import { RewardsAdminController, RewardsController, RewardsOperateurController } from './rewards.controller';

/**
 * RewardsModule — les Éclairs d'un lieu (05/12/2026, ADR-0021). À part de la
 * fidélité de la phase 20 (`LoyaltyModule`). PrismaModule est global.
 * Étape 2 (06/12) : `RecompensesService`, dépenser ses Éclairs aux paliers.
 */
@Module({
  controllers: [RewardsController, RewardsOperateurController, RewardsAdminController],
  providers: [RewardsService, RecompensesService],
  exports: [RewardsService],
})
export class RewardsModule {}
