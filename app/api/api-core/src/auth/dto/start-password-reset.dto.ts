import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

import { trimString } from '../../common/transforms/trim-string.transform';

export class StartPasswordResetDto {
  @ApiProperty({
    description: 'Email address of the account',
    example: 'user@example.com',
    format: 'email',
  })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @IsEmail()
  email!: string;
}
