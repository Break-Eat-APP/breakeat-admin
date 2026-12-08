import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';
import { ImagesService, type FichierImage } from './images.service';
import { GestionnaireDuClubGuard } from './gestionnaire-du-club.guard';

/**
 * Le dépôt d'images d'un club (30/11/2026). Réservé à ceux qui gèrent le club
 * (ORG_ADMIN, MANAGER) et au super admin — vérifié dans le service.
 */
@UseGuards(JwtAuthGuard)
@Controller('organizations/:orgId/images')
export class ImagesController {
  constructor(private readonly images: ImagesService) {}

  /** Le dépôt est-il branché ? La console montre le bouton seulement si oui. */
  @Get('disponible')
  disponible(): { disponible: boolean } {
    return { disponible: this.images.disponible };
  }

  /**
   * POST ?usage=photo-lieu|logo-club|produit-rewards|joueur-volt — une image (champ `fichier`).
   * La borne de taille est posée dans l'intercepteur : un fichier trop lourd
   * est arrêté pendant l'envoi, pas après.
   */
  @Post()
  // Les droits AVANT la lecture du fichier (audit Codex du 01/12/2026) : un
  // garde passe avant l'intercepteur. Le service les revérifie.
  @UseGuards(GestionnaireDuClubGuard)
  @UseInterceptors(FileInterceptor('fichier', { limits: { fileSize: ImagesService.TAILLE_MAX, files: 1 } }))
  deposer(
    @Param('orgId', ParseUUIDPipe) orgId: string,
    @Query('usage') usage: string,
    @CurrentUser() user: JwtPayload,
    @UploadedFile() fichier: FichierImage,
  ) {
    return this.images.deposer(orgId, user.sub, usage, fichier);
  }
}

/**
 * Le dépôt est-il branché, sans club précis : le back-office le demande AVANT
 * de créer un club (30/11/2026).
 */
@UseGuards(JwtAuthGuard)
@Controller('images')
export class ImagesEtatController {
  constructor(private readonly images: ImagesService) {}

  @Get('disponible')
  disponible(): { disponible: boolean } {
    return { disponible: this.images.disponible };
  }
}
