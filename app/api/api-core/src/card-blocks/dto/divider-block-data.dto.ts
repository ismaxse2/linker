import { Transform } from 'class-transformer';
import { IsEnum } from 'class-validator';

import { trimString } from '../../common/transforms/trim-string.transform';
import { DividerBlockVariant } from '../entities/card-block-data.types';
import { IsValidDividerText } from '../validators/is-valid-divider-text.validator';

export class DividerBlockDataDto {
  @IsEnum(DividerBlockVariant)
  variant!: DividerBlockVariant;

  @Transform(trimString)
  @IsValidDividerText()
  text?: string;
}
