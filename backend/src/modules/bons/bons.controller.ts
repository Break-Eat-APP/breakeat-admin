import { Controller, Get, Header, HttpCode, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';
import { BonsService } from './bons.service';

/**
 * LE BON ENVOYÉ À UN PROCHE (22/12/2026, 1.7.180).
 *
 *   POST /api/v1/orders/:orderId/bon   — le lien d'une commande BreakEat (client connecté)
 *   POST /api/v1/flaix/commandes/:jeton/bon — le lien d'une commande Flaix (`flaix.controller.ts`)
 *   GET  /api/v1/public/bons/:code     — la page publique, sans compte
 *
 * La lecture publique reste sous la limitation de débit commune (par adresse) :
 * la page se relit toutes les 15 s, quatre fois par minute.
 *
 * `private, no-store` (audit du 22/12) : le code de l'adresse est un droit
 * d'accès, et l'état change — ni le navigateur ni un intermédiaire ne doit
 * garder la réponse, ni la resservir une fois le lien fermé.
 */
@Controller()
export class BonsController {
  constructor(private readonly bons: BonsService) {}

  @UseGuards(JwtAuthGuard)
  @Post('orders/:orderId/bon')
  @HttpCode(200)
  pourCommande(@CurrentUser() user: JwtPayload, @Param('orderId', new ParseUUIDPipe()) orderId: string) {
    return this.bons.pourCommande(user.sub, orderId);
  }

  @Get('public/bons/:code')
  @Header('Cache-Control', 'private, no-store')
  lire(@Param('code') code: string) {
    return this.bons.lire(code);
  }
}
