import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, IsUUID, Length, Matches } from 'class-validator';

import { trimString } from '../../common/transforms/trim-string.transform';

export class ConfirmTwoFactorSettingsDto {
  @ApiProperty({
    description: 'Two-factor settings challenge identifier',
    example: '9a767780-1582-4b14-9aaf-c18257d69f27',
    format: 'uuid',
  })
  @IsUUID()
  challengeId!: string;

  @ApiProperty({
    description: 'Six-digit verification code',
    example: '123456',
    minLength: 6,
    maxLength: 6,
    pattern: '^\\d{6}$',
  })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @Length(6, 6)
  @Matches(/^\d{6}$/, {
    message: 'code must contain exactly 6 digits',
  })
  code!: string;
}
