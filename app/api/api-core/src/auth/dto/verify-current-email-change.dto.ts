import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, IsUUID, Matches } from 'class-validator';

import { trimString } from '../../common/transforms/trim-string.transform';

export class VerifyCurrentEmailChangeDto {
  @ApiProperty({
    description: 'Email change challenge identifier',
    example: '9a767780-1582-4b14-9aaf-c18257d69f27',
    format: 'uuid',
  })
  @IsUUID()
  challengeId!: string;

  @ApiProperty({
    description: 'Six-digit code sent to the current email address',
    example: '123456',
    pattern: '^\\d{6}$',
  })
  @Transform(trimString)
  @IsString()
  @Matches(/^\d{6}$/)
  code!: string;
}
