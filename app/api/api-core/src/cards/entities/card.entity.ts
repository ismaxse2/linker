import { CardBlock } from '../../card-blocks/entities/card-block.entity';

export class Card {
  id!: string;
  publicId!: string;
  userId!: string;
  name!: string;
  title!: string | null;
  subtitle!: string | null;
  avatarKey!: string | null;
  createdAt!: Date;
}

export interface CardWithBlocks extends Card {
  blocks: CardBlock[];
}
