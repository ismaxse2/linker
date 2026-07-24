import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

import { trimString } from '../../common/transforms/trim-string.transform';

export class CreateCardDto {
  @ApiProperty({
    description: 'Internal card name visible to its owner',
    example: 'My business card',
    maxLength: 50,
  })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  name!: string;
}
