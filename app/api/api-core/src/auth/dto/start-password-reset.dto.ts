import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';
import { trimString } from '../../common/transforms/trim-string.transform';

export class StartPasswordResetDto {
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @IsEmail()
  email!: string;
}
