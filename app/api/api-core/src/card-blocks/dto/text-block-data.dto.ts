import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsNotEmpty, IsString, MaxLength } from 'class-validator';

import { trimString } from '../../common/transforms/trim-string.transform';
import { TextBlockVariant } from '../entities/card-block-data.types';

export class TextBlockDataDto {
  @ApiProperty({
    description: 'Block text',
    example: 'About me',
    maxLength: 600,
  })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(600)
  text!: string;

  @ApiProperty({
    description: 'Text display variant',
    enum: TextBlockVariant,
    enumName: 'TextBlockVariant',
    example: TextBlockVariant.BODY,
  })
  @IsEnum(TextBlockVariant)
  variant!: TextBlockVariant;
}
