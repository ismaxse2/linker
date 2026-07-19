import { Transform } from 'class-transformer';
import { IsEmail, IsString, Matches } from 'class-validator';
import { trimString } from '../../common/transforms/trim-string.transform';

export class VerifyRegistrationDto {
  @Transform(trimString)
  @IsEmail()
  email!: string;

  @Transform(trimString)
  @IsString()
  @Matches(/^\d{6}$/)
  code!: string;
}
