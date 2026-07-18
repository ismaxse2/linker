import { Transform } from 'class-transformer';
import { IsEnum, IsNotEmpty, IsString, MaxLength } from 'class-validator';

import { TextBlockVariant } from '../entities/card-block-data.types';
import { trimString } from '../../common/transforms/trim-string.transform';

export class TextBlockDataDto {
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(600)
  text!: string;

  @IsEnum(TextBlockVariant)
  variant!: TextBlockVariant;
}
