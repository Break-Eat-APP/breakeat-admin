import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { BonsController } from './bons.controller';
import { BonsService } from './bons.service';

/**
 * LE BON ENVOYÉ À UN PROCHE (22/12/2026, 1.7.180). Module additif : le retirer,
 * c'est supprimer ce dossier, sa ligne dans `app.module.ts` et la route
 * `flaix/commandes/:jeton/bon`.
 */
@Module({
  imports: [ConfigModule],
  controllers: [BonsController],
  providers: [BonsService],
  exports: [BonsService],
})
export class BonsModule {}
