import { ApiProperty } from '@nestjs/swagger';

import type { CardBlockData } from '../entities/card-block-data.types';
import { CardBlockType } from '../../generated/prisma/enums';

export class CardBlockResponseDto {
  @ApiProperty({
    description: 'Block identifier',
    example: '9a767780-1582-4b14-9aaf-c18257d69f27',
    format: 'uuid',
  })
  id!: string;

  @ApiProperty({
    description: 'Parent card identifier',
    example: 'bf6f4e49-b71d-46a4-8faf-a0f9a7374473',
    format: 'uuid',
  })
  cardId!: string;

  @ApiProperty({
    description: 'Block type',
    enum: CardBlockType,
    enumName: 'CardBlockType',
  })
  type!: CardBlockType;

  @ApiProperty({
    description: 'Zero-based block position',
    example: 0,
    minimum: 0,
  })
  position!: number;

  @ApiProperty({
    description: 'Block data',
    type: 'object',
    additionalProperties: true,
  })
  data!: CardBlockData;
}
