import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail } from 'class-validator';

import { trimString } from '../../common/transforms/trim-string.transform';

export class ResendRegistrationOtpDto {
  @ApiProperty({
    description: 'Email address awaiting registration confirmation',
    example: 'user@example.com',
    format: 'email',
  })
  @Transform(trimString)
  @IsEmail()
  email!: string;
}
