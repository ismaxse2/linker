import { CardBlockType } from '../../generated/prisma/enums';
import { CardBlockData } from '../../card-blocks/entities/card-block-data.types';

export class PublicCardBlockResponseDto {
  type!: CardBlockType;
  position!: number;
  data!: CardBlockData;
}

export class PublicCardResponseDto {
  publicId!: string;
  name!: string;
  title!: string | null;
  subtitle!: string | null;
  avatarUrl!: string | null;
  createdAt!: Date;
  blocks!: PublicCardBlockResponseDto[];
}
