import { ApiExtraModels, ApiProperty, getSchemaPath } from '@nestjs/swagger';
import {
  plainToInstance,
  Transform,
  TransformFnParams,
} from 'class-transformer';
import { IsDefined, IsEnum, IsObject, ValidateNested } from 'class-validator';

import { CardBlockType } from '../../generated/prisma/enums';
import { ButtonBlockDataDto } from './button-block-data.dto';
import { DividerBlockDataDto } from './divider-block-data.dto';
import { TextBlockDataDto } from './text-block-data.dto';

type CardBlockDataDto =
  TextBlockDataDto | ButtonBlockDataDto | DividerBlockDataDto;

type CardBlockSource = {
  type?: unknown;
};

function transformCardBlockData({ value, obj }: TransformFnParams): unknown {
  const source = obj as CardBlockSource;

  switch (source.type) {
    case CardBlockType.TEXT:
      return plainToInstance(TextBlockDataDto, value);

    case CardBlockType.BUTTON:
      return plainToInstance(ButtonBlockDataDto, value);

    case CardBlockType.DIVIDER:
      return plainToInstance(DividerBlockDataDto, value);

    default:
      return value as unknown;
  }
}

@ApiExtraModels(TextBlockDataDto, ButtonBlockDataDto, DividerBlockDataDto)
export class CreateCardBlockDto {
  @ApiProperty({
    description: 'Block type',
    enum: CardBlockType,
    enumName: 'CardBlockType',
    example: CardBlockType.TEXT,
  })
  @IsEnum(CardBlockType)
  type!: CardBlockType;

  @ApiProperty({
    description: 'Block data. Structure depends on the block type.',
    oneOf: [
      {
        $ref: getSchemaPath(TextBlockDataDto),
      },
      {
        $ref: getSchemaPath(ButtonBlockDataDto),
      },
      {
        $ref: getSchemaPath(DividerBlockDataDto),
      },
    ],
    example: {
      text: 'About me',
      variant: 'BODY',
    },
  })
  @IsDefined()
  @IsObject()
  @Transform(transformCardBlockData)
  @ValidateNested()
  data!: CardBlockDataDto;
}
