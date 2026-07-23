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
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @IsEmail()
  email!: string;

  @Transform(trimString)
  @IsString()
  @Length(6, 6)
  @Matches(/^\d{6}$/)
  code!: string;
}
