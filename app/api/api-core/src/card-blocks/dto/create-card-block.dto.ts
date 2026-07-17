import { plainToInstance, Transform } from 'class-transformer';
import { IsDefined, IsEnum, IsObject, ValidateNested } from 'class-validator';

import { CardBlockType } from '../../generated/prisma/enums';
import { ButtonBlockDataDto } from './button-block-data.dto';
import { DividerBlockDataDto } from './divider-block-data.dto';
import { TextBlockDataDto } from './text-block-data.dto';

type CardBlockDataDto =
  TextBlockDataDto | ButtonBlockDataDto | DividerBlockDataDto;

export class CreateCardBlockDto {
  @IsEnum(CardBlockType)
  type!: CardBlockType;

  @IsDefined()
  @IsObject()
  @Transform(({ value, obj }) => {
    switch (obj.type) {
      case CardBlockType.TEXT:
        return plainToInstance(TextBlockDataDto, value);

      case CardBlockType.BUTTON:
        return plainToInstance(ButtonBlockDataDto, value);

      case CardBlockType.DIVIDER:
        return plainToInstance(DividerBlockDataDto, value);

      default:
        return value;
    }
  })
  @ValidateNested()
  data!: CardBlockDataDto;
}
