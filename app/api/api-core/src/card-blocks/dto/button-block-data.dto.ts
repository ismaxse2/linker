import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

import { trimString } from '../../common/transforms/trim-string.transform';
import { ButtonIcon, ButtonType } from '../entities/card-block-data.types';
import { IsValidButtonMessage } from '../validators/is-valid-button-message.validator';
import { IsValidButtonValue } from '../validators/is-valid-button-value.validator';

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
  @IsValidButtonValue()
  value!: string;

  @Transform(trimString)
  @IsValidButtonMessage()
  message?: string;

  @IsOptional()
  @IsEnum(ButtonIcon)
  icon?: ButtonIcon;
}
