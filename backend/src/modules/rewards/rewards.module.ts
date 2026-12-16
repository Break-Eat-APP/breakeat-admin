import { Module } from '@nestjs/common';
import { RewardsService } from './rewards.service';
import { RecompensesService } from './recompenses.service';
import { VoltClubService } from './volt-club.service';
import { ComptoirService } from './comptoir.service';
import {
  RewardsAdminController,
  RewardsComptoirController,
  RewardsController,
  RewardsOperateurController,
} from './rewards.controller';

/**
 * RewardsModule — les Éclairs d'un lieu (05/12/2026, ADR-0021). À part de la
 * fidélité de la phase 20 (`LoyaltyModule`). PrismaModule est global.
 * Étape 2 (06/12) : `RecompensesService`, dépenser ses Éclairs aux paliers.
 * VOLT CLUB (08/12, ADR-0027) : `VoltClubService`, les cartes de joueurs et les défis.
 * Téléphone du comptoir (16/12, ADR-0030) : `ComptoirService`, sans compte.
 */
@Module({
  controllers: [RewardsController, RewardsOperateurController, RewardsAdminController, RewardsComptoirController],
  providers: [RewardsService, RecompensesService, VoltClubService, ComptoirService],
  exports: [RewardsService],
})
export class RewardsModule {}
