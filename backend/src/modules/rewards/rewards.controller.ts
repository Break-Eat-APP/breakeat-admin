import { Body, Controller, Get, Param, ParseUUIDPipe, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../../common/guards/optional-jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';
import { RewardsService } from './rewards.service';
import { ReglerProgrammeDto } from './dto/regler-programme.dto';

/**
 * REWARDS, CÔTÉ CLIENT (05/12/2026, ADR-0021).
 *
 * Le client ne fait que LIRE : aucune route ne lui permet de créditer ou de
 * consommer quoi que ce soit. Son identité vient du jeton, jamais de l'URL.
 *
 *   GET /rewards/venues/:venueId  — le plan du lieu (+ ses Éclairs s'il est connecté)
 *   GET /rewards/me               — les lieux où il a des Éclairs cette saison
 */
@Controller('rewards')
export class RewardsController {
  constructor(private readonly rewards: RewardsService) {}

  @UseGuards(OptionalJwtAuthGuard)
  @Get('venues/:venueId')
  async lieu(@Param('venueId', ParseUUIDPipe) venueId: string, @CurrentUser() user?: JwtPayload) {
    if (user?.sub) return this.rewards.monLieu(user.sub, venueId);
    return { programme: await this.rewards.programmePublic(venueId), saison: null, eclairs: null, mouvements: [] };
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  mesLieux(@CurrentUser() user: JwtPayload) {
    return this.rewards.mesLieux(user.sub);
  }
}

/**
 * REWARDS, CÔTÉ CONSOLE DU CLUB : le plan d'un lieu. Droits vérifiés dans le
 * service (ORG_ADMIN, MANAGER du club ; super admin relu en base).
 *
 *   GET /organizations/:orgId/venues/:venueId/rewards
 *   PUT /organizations/:orgId/venues/:venueId/rewards
 */
@UseGuards(JwtAuthGuard)
@Controller('organizations/:orgId/venues/:venueId/rewards')
export class RewardsAdminController {
  constructor(private readonly rewards: RewardsService) {}

  @Get()
  lire(
    @Param('orgId', ParseUUIDPipe) orgId: string,
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.rewards.programmeAdmin(orgId, venueId, user.sub);
  }

  @Put()
  regler(
    @Param('orgId', ParseUUIDPipe) orgId: string,
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @CurrentUser() user: JwtPayload,
    @Body() dto: ReglerProgrammeDto,
  ) {
    return this.rewards.reglerProgramme(orgId, venueId, user.sub, dto);
  }
}
