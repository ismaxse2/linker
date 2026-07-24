import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

import { trimString } from '../../common/transforms/trim-string.transform';

export class StartEmailChangeDto {
  @Transform(trimString)
  @IsEmail()
  newEmail!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  currentPassword!: string;
}
