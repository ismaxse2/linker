import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';

import { DividerBlockVariant } from '../entities/card-block-data.types';
import { trimString } from '../../common/transforms/trim-string.transform';

export class DividerBlockDataDto {
  @IsEnum(DividerBlockVariant)
  variant!: DividerBlockVariant;

  @ValidateIf(
    (dto: DividerBlockDataDto) =>
      dto.variant === DividerBlockVariant.LINE_WITH_TEXT,
  )
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  text?: string;
}
