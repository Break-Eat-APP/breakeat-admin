import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ImagesController, ImagesEtatController } from './images.controller';
import { GestionnaireDuClubGuard } from './gestionnaire-du-club.guard';
import { ADRESSE_PUBLIQUE_IMAGES, DEPOT_FICHIERS, ImagesService } from './images.service';
import { adressePublique, creerDepotS3, type ReglagesStockage } from './depot-s3';

/**
 * Le dépôt d'images (30/11/2026) — le second module qui accepte un
 * TÉLÉVERSEMENT, après `documents`. Même discipline : taille bornée par
 * l'intercepteur ET le service, type vérifié sur le contenu, droits relus en
 * base à chaque dépôt.
 */
@Module({
  controllers: [ImagesController, ImagesEtatController],
  providers: [
    ImagesService,
    GestionnaireDuClubGuard,
    {
      provide: DEPOT_FICHIERS,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => creerDepotS3(config.get<ReglagesStockage>('app.storage')),
    },
    {
      provide: ADRESSE_PUBLIQUE_IMAGES,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => adressePublique(config.get<ReglagesStockage>('app.storage')),
    },
  ],
})
export class ImagesModule {}
