import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { GlobalRole } from '../../common/enums/role.enum';
import { BlasonsService } from './blasons.service';
import { BlasonDto, ImporterBlasonsDto, ModifierBlasonDto } from './dto/blason.dto';

/**
 * /api/v1/backoffice/blasons — la bibliothèque des blasons (29/11/2026).
 * SUPER_ADMIN seulement : elle sert tous les clubs de la plateforme.
 */
@Controller('backoffice/blasons')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(GlobalRole.SUPER_ADMIN)
export class BlasonsController {
  constructor(private readonly blasons: BlasonsService) {}

  @Get()
  lister() {
    return this.blasons.lister();
  }

  @Post()
  creer(@Body() dto: BlasonDto) {
    return this.blasons.creer(dto);
  }

  /** Toute une ligue d'un coup (29/11/2026). Déclarée AVANT `:id`. */
  @Post('import')
  importer(@Body() dto: ImporterBlasonsDto) {
    return this.blasons.importer(dto);
  }

  @Patch(':id')
  modifier(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ModifierBlasonDto) {
    return this.blasons.modifier(id, dto);
  }

  @Delete(':id')
  supprimer(@Param('id', ParseUUIDPipe) id: string) {
    return this.blasons.supprimer(id);
  }
}
