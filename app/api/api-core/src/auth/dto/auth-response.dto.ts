import { ApiProperty } from '@nestjs/swagger';

export class AccessTokenResponseDto {
  @ApiProperty({
    description: 'JWT access token',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  })
  accessToken!: string;
}

export class ChallengeResponseDto {
  @ApiProperty({
    description: 'Temporary challenge identifier',
    example: '9a767780-1582-4b14-9aaf-c18257d69f27',
    format: 'uuid',
  })
  challengeId!: string;
}

export class CurrentUserResponseDto {
  @ApiProperty({
    description: 'User identifier',
    example: '9a767780-1582-4b14-9aaf-c18257d69f27',
    format: 'uuid',
  })
  id!: string;

  @ApiProperty({
    description: 'Current user email address',
    example: 'user@example.com',
    format: 'email',
  })
  email!: string;
}

export class RegisteredUserResponseDto {
  @ApiProperty({
    description: 'User identifier',
    example: '9a767780-1582-4b14-9aaf-c18257d69f27',
    format: 'uuid',
  })
  id!: string;

  @ApiProperty({
    description: 'Registered email address',
    example: 'user@example.com',
    format: 'email',
  })
  email!: string;

  @ApiProperty({
    description: 'Whether two-factor authentication is enabled',
    example: false,
  })
  twoFactorEnabled!: boolean;

  @ApiProperty({
    description: 'User registration timestamp',
    example: '2026-07-24T10:30:00.000Z',
    format: 'date-time',
  })
  createdAt!: Date;
}

export class LoginSuccessResponseDto extends AccessTokenResponseDto {
  @ApiProperty({
    description: 'Indicates that login is complete',
    enum: [false],
    example: false,
  })
  requiresTwoFactor!: false;
}

export class LoginTwoFactorRequiredResponseDto extends ChallengeResponseDto {
  @ApiProperty({
    description: 'Indicates that a two-factor code must be verified',
    enum: [true],
    example: true,
  })
  requiresTwoFactor!: true;
}

export class EmailChangeChallengeResponseDto extends ChallengeResponseDto {
  @ApiProperty({
    description: 'Current email-change verification step',
    enum: ['verify-current-email', 'verify-new-email'],
    example: 'verify-current-email',
  })
  step!: 'verify-current-email' | 'verify-new-email';
}

export class EmailChangeNewEmailResponseDto extends ChallengeResponseDto {
  @ApiProperty({
    description: 'Current email-change verification step',
    enum: ['verify-new-email'],
    example: 'verify-new-email',
  })
  step!: 'verify-new-email';
}
