import { CardBlock } from '../../card-blocks/entities/card-block.entity';

export class Card {
  id!: string;
  publicId!: string;
  userId!: string;
  name!: string;
  createdAt!: Date;
}

export interface CardWithBlocks extends Card {
  blocks: CardBlock[];
}
