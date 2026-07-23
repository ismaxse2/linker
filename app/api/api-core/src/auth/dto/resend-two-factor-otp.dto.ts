import { IsUUID } from 'class-validator';

export class ResendTwoFactorOtpDto {
  @IsUUID()
  challengeId!: string;
}
