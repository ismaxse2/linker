import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

import { trimString } from '../../common/transforms/trim-string.transform';

export class LoginDto {
  @ApiProperty({
    description: 'Registered email address',
    example: 'user@example.com',
    format: 'email',
  })
  @Transform(trimString)
  @IsEmail()
  email!: string;

  @ApiProperty({
    description: 'Account password',
    example: 'StrongPassword123!',
    minLength: 8,
    maxLength: 128,
    writeOnly: true,
  })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;
}
