import { Module } from '@nestjs/common';
import { CardBlocksController } from './card-blocks.controller';
import { CardBlocksService } from './card-blocks.service';
import { CardBlocksRepository } from './repositories/card-blocks.repository';
import { PrismaCardBlocksRepository } from './repositories/prisma-card-blocks.repository';
import { CardsModule } from '../cards/cards.module';

@Module({
  imports: [CardsModule],
  controllers: [CardBlocksController],
  providers: [
    CardBlocksService,
    {
      provide: CardBlocksRepository,
      useClass: PrismaCardBlocksRepository,
    },
  ],
})
export class CardBlocksModule {}
