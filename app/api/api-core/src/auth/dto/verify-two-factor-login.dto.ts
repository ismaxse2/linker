import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, IsUUID, Length, Matches } from 'class-validator';

import { trimString } from '../../common/transforms/trim-string.transform';

export class VerifyTwoFactorLoginDto {
  @ApiProperty({
    description: 'Two-factor login challenge identifier',
    example: '9a767780-1582-4b14-9aaf-c18257d69f27',
    format: 'uuid',
  })
  @IsString()
  @IsNotEmpty()
  @IsUUID()
  challengeId!: string;

  @ApiProperty({
    description: 'Six-digit two-factor authentication code',
    example: '123456',
    minLength: 6,
    maxLength: 6,
    pattern: '^\\d{6}$',
  })
  @Transform(trimString)
  @IsString()
  @Length(6, 6)
  @Matches(/^\d{6}$/)
  code!: string;
}
