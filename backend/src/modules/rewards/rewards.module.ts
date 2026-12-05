import { Module } from '@nestjs/common';
import { RewardsService } from './rewards.service';
import { RewardsAdminController, RewardsController } from './rewards.controller';

/**
 * RewardsModule — les Éclairs d'un lieu (05/12/2026, ADR-0021). À part de la
 * fidélité de la phase 20 (`LoyaltyModule`). PrismaModule est global.
 */
@Module({
  controllers: [RewardsController, RewardsAdminController],
  providers: [RewardsService],
  exports: [RewardsService],
})
export class RewardsModule {}
