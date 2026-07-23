import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, IsUUID, Length, Matches } from 'class-validator';
import { trimString } from '../../common/transforms/trim-string.transform';

export class VerifyTwoFactorLoginDto {
  @IsString()
  @IsNotEmpty()
  @IsUUID()
  challengeId!: string;

  @Transform(trimString)
  @IsString()
  @Length(6, 6)
  @Matches(/^\d{6}$/)
  code!: string;
}
