import { Module } from '@nestjs/common';

import { CardBlocksRepository } from '../card-blocks/repositories/card-blocks.repository';
import { PrismaCardBlocksRepository } from '../card-blocks/repositories/prisma-card-blocks.repository';
import { CardsController } from './cards.controller';
import { CardsService } from './cards.service';
import { CardsRepository } from './repositories/cards.repository';
import { PrismaCardsRepository } from './repositories/prisma-cards.repository';
import { ImagesModule } from '../images/images.module';
import { StorageModule } from '../storage/storage.module';

@Module({
  imports: [ImagesModule, StorageModule],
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
