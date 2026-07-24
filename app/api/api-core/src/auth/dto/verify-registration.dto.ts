import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, Matches } from 'class-validator';

import { trimString } from '../../common/transforms/trim-string.transform';

export class VerifyRegistrationDto {
  @ApiProperty({
    description: 'Email address used to start registration',
    example: 'user@example.com',
    format: 'email',
  })
  @Transform(trimString)
  @IsEmail()
  email!: string;

  @ApiProperty({
    description: 'Six-digit registration verification code',
    example: '123456',
    pattern: '^\\d{6}$',
  })
  @Transform(trimString)
  @IsString()
  @Matches(/^\d{6}$/)
  code!: string;
}
