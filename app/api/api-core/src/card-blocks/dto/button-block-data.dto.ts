import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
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
  @ApiProperty({
    description: 'Button action type',
    enum: ButtonType,
    enumName: 'ButtonType',
    example: ButtonType.URL,
  })
  @IsEnum(ButtonType)
  buttonType!: ButtonType;

  @ApiProperty({
    description: 'Button title',
    example: 'Open website',
    maxLength: 80,
  })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  title!: string;

  @ApiPropertyOptional({
    description: 'Optional button subtitle',
    example: 'View my portfolio',
    maxLength: 250,
  })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(250)
  subtitle?: string;

  @ApiProperty({
    description:
      'Button target. Email for EMAIL, HTTP URL for URL, phone number for PHONE.',
    example: 'https://example.com',
    maxLength: 1000,
  })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  @IsValidButtonValue()
  value!: string;

  @ApiPropertyOptional({
    description: 'Optional email body. Allowed only when buttonType is EMAIL.',
    example: 'Hello! I would like to discuss a project.',
    maxLength: 1000,
  })
  @Transform(trimString)
  @IsValidButtonMessage()
  message?: string;

  @ApiPropertyOptional({
    description: 'Optional button icon',
    enum: ButtonIcon,
    enumName: 'ButtonIcon',
    example: ButtonIcon.LINK,
  })
  @IsOptional()
  @IsEnum(ButtonIcon)
  icon?: ButtonIcon;
}
