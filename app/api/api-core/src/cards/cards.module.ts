import { Module } from '@nestjs/common';
import { CardsService } from './cards.service';
import { CardsController } from './cards.controller';
import { CardsRepository } from './repositories/cards.repository';
import { PrismaCardsRepository } from './repositories/prisma-cards.repository';

@Module({
  controllers: [CardsController],
  providers: [
    CardsService,
    {
      provide: CardsRepository,
      useClass: PrismaCardsRepository,
    },
  ],
  exports: [CardsRepository],
})
export class CardsModule {}
