import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

import { trimString } from '../../common/transforms/trim-string.transform';

export class StartEmailChangeDto {
  @ApiProperty({
    description: 'New email address',
    example: 'new-email@example.com',
    format: 'email',
  })
  @Transform(trimString)
  @IsEmail()
  newEmail!: string;

  @ApiProperty({
    description: 'Current account password',
    example: 'StrongPassword123!',
    minLength: 8,
    maxLength: 128,
    writeOnly: true,
  })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  currentPassword!: string;
}
