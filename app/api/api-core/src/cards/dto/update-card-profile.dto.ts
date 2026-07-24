import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength } from 'class-validator';

import { trimString } from '../../common/transforms/trim-string.transform';

export class UpdateCardProfileDto {
  @ApiPropertyOptional({
    description: 'Public card title',
    example: 'Max Mustermann',
    maxLength: 80,
    nullable: true,
  })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(80)
  title?: string;

  @ApiPropertyOptional({
    description: 'Public card subtitle',
    example: 'Full-stack developer',
    maxLength: 200,
    nullable: true,
  })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(200)
  subtitle?: string;
}
