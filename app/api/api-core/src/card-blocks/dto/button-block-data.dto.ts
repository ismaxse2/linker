import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

import { ButtonIcon, ButtonType } from '../entities/card-block-data.types';
import { trimString } from '../../common/transforms/trim-string.transform';

export class ButtonBlockDataDto {
  @IsEnum(ButtonType)
  buttonType!: ButtonType;

  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  title!: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(250)
  subtitle?: string;

  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  value!: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(1000)
  message?: string;

  @IsOptional()
  @IsEnum(ButtonIcon)
  icon?: ButtonIcon;
}
