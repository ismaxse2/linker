import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CompletePasswordResetDto {
  @ApiProperty({
    description: 'Verified password reset challenge identifier',
    example: '9a767780-1582-4b14-9aaf-c18257d69f27',
    format: 'uuid',
  })
  @IsString()
  @IsNotEmpty()
  @IsUUID()
  challengeId!: string;

  @ApiProperty({
    description: 'New account password',
    example: 'NewStrongPassword123!',
    minLength: 8,
    maxLength: 128,
    writeOnly: true,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  @MaxLength(128)
  password!: string;
}
