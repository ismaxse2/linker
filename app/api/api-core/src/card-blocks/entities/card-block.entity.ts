import { CardBlockType } from '../../generated/prisma/enums';
import { CardBlockData } from './card-block-data.types';

export class CardBlock {
  id!: string;
  cardId!: string;
  type!: CardBlockType;
  position!: number;
  data!: CardBlockData;
}
