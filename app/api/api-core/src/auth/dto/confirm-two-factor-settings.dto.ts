import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, IsUUID, Length, Matches } from 'class-validator';
import { trimString } from '../../common/transforms/trim-string.transform';

export class ConfirmTwoFactorSettingsDto {
  @IsUUID()
  challengeId!: string;

  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @Length(6, 6)
  @Matches(/^\d{6}$/, {
    message: 'code must contain exactly 6 digits',
  })
  code!: string;
}
