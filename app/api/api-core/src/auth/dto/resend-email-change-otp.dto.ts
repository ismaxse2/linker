import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class ResendEmailChangeOtpDto {
  @ApiProperty({
    description: 'Email change challenge identifier',
    example: '9a767780-1582-4b14-9aaf-c18257d69f27',
    format: 'uuid',
  })
  @IsUUID()
  challengeId!: string;
}
