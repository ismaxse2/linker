import { ApiProperty } from '@nestjs/swagger';

import type { CardBlockData } from '../../card-blocks/entities/card-block-data.types';
import { CardBlockType } from '../../generated/prisma/enums';

export class PublicCardBlockResponseDto {
  @ApiProperty({
    description: 'Block type',
    enum: CardBlockType,
    enumName: 'CardBlockType',
    example: CardBlockType.TEXT,
  })
  type!: CardBlockType;

  @ApiProperty({
    description: 'Block position in the card',
    example: 0,
    minimum: 0,
  })
  position!: number;

  @ApiProperty({
    description: 'Block data. Its structure depends on the block type.',
    type: 'object',
    additionalProperties: true,
    example: {
      text: 'About me',
      variant: 'BODY',
    },
  })
  data!: CardBlockData;
}

export class PublicCardResponseDto {
  @ApiProperty({
    description: 'Public identifier used in the card URL',
    example: '1eV4l2zFQ9sK',
  })
  publicId!: string;

  @ApiProperty({
    description: 'Card name',
    example: 'My business card',
  })
  name!: string;

  @ApiProperty({
    description: 'Public card title',
    example: 'Max Mustermann',
    nullable: true,
  })
  title!: string | null;

  @ApiProperty({
    description: 'Public card subtitle',
    example: 'Full-stack developer',
    nullable: true,
  })
  subtitle!: string | null;

  @ApiProperty({
    description: 'Public avatar URL',
    example: 'https://storage.example.com/cards/avatar.webp',
    nullable: true,
  })
  avatarUrl!: string | null;

  @ApiProperty({
    description: 'Card creation timestamp',
    example: '2026-07-24T10:30:00.000Z',
    format: 'date-time',
  })
  createdAt!: Date;

  @ApiProperty({
    description: 'Public card blocks ordered by position',
    type: () => PublicCardBlockResponseDto,
    isArray: true,
  })
  blocks!: PublicCardBlockResponseDto[];
}
