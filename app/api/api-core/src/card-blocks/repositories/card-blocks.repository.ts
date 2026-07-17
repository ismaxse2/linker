import { CardBlockType } from '../../generated/prisma/enums';
import { CardBlockData } from '../entities/card-block-data.types';
import { CardBlock } from '../entities/card-block.entity';

export interface CreateCardBlockData {
  cardId: string;
  type: CardBlockType;
  position: number;
  data: CardBlockData;
}

export abstract class CardBlocksRepository {
  abstract create(data: CreateCardBlockData): Promise<CardBlock>;
  abstract findByCardId(cardId: string): Promise<CardBlock[]>;
  abstract findById(id: string): Promise<CardBlock | null>;
  abstract update(id: string, data: CardBlockData): Promise<CardBlock | null>;
  abstract remove(id: string): Promise<boolean>;
  abstract normalizePositions(cardId: string): Promise<void>;
  abstract move(
    cardId: string,
    blockId: string,
    position: number,
  ): Promise<CardBlock | null>;
}
