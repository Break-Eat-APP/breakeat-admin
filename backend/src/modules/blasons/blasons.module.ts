import { Module } from '@nestjs/common';
import { BlasonsController } from './blasons.controller';
import { BlasonsService } from './blasons.service';

/** La bibliothèque des blasons des clubs adverses (29/11/2026). */
@Module({
  controllers: [BlasonsController],
  providers: [BlasonsService],
})
export class BlasonsModule {}
