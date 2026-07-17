import { CardBlockType } from '../../generated/prisma/enums';
import { CardBlockData } from '../entities/card-block-data.types';
import { CardBlock } from '../entities/card-block.entity';

interface PrismaCardBlockRecord {
  id: string;
  cardId: string;
  type: CardBlockType;
  position: number;
  data: unknown;
}

export class CardBlockMapper {
  static toDomain(block: PrismaCardBlockRecord): CardBlock {
    return {
      id: block.id,
      cardId: block.cardId,
      type: block.type,
      position: block.position,
      data: block.data as CardBlockData,
    };
  }
}
