import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum } from 'class-validator';

import { trimString } from '../../common/transforms/trim-string.transform';
import { DividerBlockVariant } from '../entities/card-block-data.types';
import { IsValidDividerText } from '../validators/is-valid-divider-text.validator';

export class DividerBlockDataDto {
  @ApiProperty({
    description: 'Divider display variant',
    enum: DividerBlockVariant,
    enumName: 'DividerBlockVariant',
    example: DividerBlockVariant.LINE,
  })
  @IsEnum(DividerBlockVariant)
  variant!: DividerBlockVariant;

  @ApiPropertyOptional({
    description:
      'Divider text. Required only for LINE_WITH_TEXT and forbidden for other variants.',
    example: 'Contacts',
    maxLength: 80,
  })
  @Transform(trimString)
  @IsValidDividerText()
  text?: string;
}
