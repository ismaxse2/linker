import { Transform } from 'class-transformer';
import { IsString, IsUUID, Matches } from 'class-validator';

import { trimString } from '../../common/transforms/trim-string.transform';

export class VerifyCurrentEmailChangeDto {
  @IsUUID()
  challengeId!: string;

  @Transform(trimString)
  @IsString()
  @Matches(/^\d{6}$/)
  code!: string;
}
