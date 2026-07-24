import { CardBlockType } from '../../generated/prisma/enums';
import { CardBlockData } from '../entities/card-block-data.types';
import { CardBlock } from '../entities/card-block.entity';

export interface CreateCardBlockData {
  cardId: string;
  type: CardBlockType;
  data: CardBlockData;
}

export abstract class CardBlocksRepository {
  abstract createAtEnd(
    data: CreateCardBlockData,
    maxBlocks: number,
  ): Promise<CardBlock | null>;

  abstract findByCardId(cardId: string): Promise<CardBlock[]>;

  abstract findById(id: string): Promise<CardBlock | null>;

  abstract update(id: string, data: CardBlockData): Promise<CardBlock | null>;

  abstract removeAndNormalize(
    cardId: string,
    blockId: string,
  ): Promise<boolean>;

  abstract move(
    cardId: string,
    blockId: string,
    position: number,
  ): Promise<CardBlock | null>;
}
