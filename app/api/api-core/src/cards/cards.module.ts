import { Module } from '@nestjs/common';
import { CardsService } from './cards.service';
import { CardsController } from './cards.controller';
import { InMemoryCardsRepository } from './repositories/in-memory-cards.repository';
import { CardsRepository } from './repositories/cards.repository';

@Module({
  controllers: [CardsController],
  providers: [
    CardsService,
    {
      provide: CardsRepository,
      useClass: InMemoryCardsRepository,
    },
  ],
})
export class CardsModule {}
