import { Module } from '@nestjs/common';

import { CardBlocksRepository } from '../card-blocks/repositories/card-blocks.repository';
import { PrismaCardBlocksRepository } from '../card-blocks/repositories/prisma-card-blocks.repository';
import { CardsController } from './cards.controller';
import { CardsService } from './cards.service';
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
    {
      provide: CardBlocksRepository,
      useClass: PrismaCardBlocksRepository,
    },
  ],
  exports: [CardsRepository],
})
export class CardsModule {}
