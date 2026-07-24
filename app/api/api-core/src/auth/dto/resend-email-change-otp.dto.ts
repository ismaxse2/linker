import { IsUUID } from 'class-validator';

export class ResendEmailChangeOtpDto {
  @IsUUID()
  challengeId!: string;
}
