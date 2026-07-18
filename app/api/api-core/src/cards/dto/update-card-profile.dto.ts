import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { trimString } from '../../common/transforms/trim-string.transform';

export class UpdateCardProfileDto {
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(80)
  title?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(200)
  subtitle?: string;
}
