import { Body, Controller, Get, Put, Query, UseGuards } from '@nestjs/common';
import { Allow } from 'class-validator';
import { GlobalRole } from '../../common/enums/role.enum';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { VersionAppService } from './version-app.service';

/**
 * GET /api/v1/app/version?plateforme=ios&version=1.1.4 — PUBLIC : l'app le
 * lit avant même la connexion. Ne rend que la décision et les versions.
 */
@Controller('app')
export class VersionAppPublicController {
  constructor(private readonly service: VersionAppService) {}

  @Get('version')
  version(@Query('plateforme') plateforme?: string, @Query('version') version?: string) {
    return this.service.decision(plateforme, version);
  }
}

/** Le corps est validé par `validerReglage` : les champs restent libres ici. */
export class ReglerVersionsDto {
  @Allow() ios?: unknown;
  @Allow() android?: unknown;
  @Allow() message?: unknown;
}

/** GET / PUT /api/v1/backoffice/version-app — SUPER_ADMIN seulement. */
@Controller('backoffice/version-app')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(GlobalRole.SUPER_ADMIN)
export class VersionAppBackofficeController {
  constructor(private readonly service: VersionAppService) {}

  @Get()
  lire() {
    return this.service.reglage(Date.now(), true);
  }

  @Put()
  regler(@Body() dto: ReglerVersionsDto) {
    return this.service.regler(dto);
  }
}
