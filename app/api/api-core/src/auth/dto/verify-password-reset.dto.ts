import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Length,
  Matches,
} from 'class-validator';

import { trimString } from '../../common/transforms/trim-string.transform';

export class VerifyPasswordResetDto {
  @ApiProperty({
    description: 'Email address used to request password reset',
    example: 'user@example.com',
    format: 'email',
  })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @IsEmail()
  email!: string;

  @ApiProperty({
    description: 'Six-digit password reset code',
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
