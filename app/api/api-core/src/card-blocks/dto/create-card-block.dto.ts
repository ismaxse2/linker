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

export class CreateCardBlockDto {
  @IsEnum(CardBlockType)
  type!: CardBlockType;

  @IsDefined()
  @IsObject()
  @Transform(transformCardBlockData)
  @ValidateNested()
  data!: CardBlockDataDto;
}
