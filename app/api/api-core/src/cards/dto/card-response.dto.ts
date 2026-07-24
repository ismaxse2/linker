import { ApiProperty } from '@nestjs/swagger';

export class CardResponseDto {
  @ApiProperty({
    description: 'Internal card identifier',
    example: '9a767780-1582-4b14-9aaf-c18257d69f27',
    format: 'uuid',
  })
  id!: string;

  @ApiProperty({
    description: 'Public identifier used in the public card URL',
    example: '1eV4l2zFQ9sK',
  })
  publicId!: string;

  @ApiProperty({
    description: 'Internal card name',
    example: 'My business card',
  })
  name!: string;

  @ApiProperty({
    description: 'Public card title',
    example: 'Max Mustermann',
    nullable: true,
  })
  title!: string | null;

  @ApiProperty({
    description: 'Public card subtitle',
    example: 'Full-stack developer',
    nullable: true,
  })
  subtitle!: string | null;

  @ApiProperty({
    description: 'Public avatar URL',
    example: 'https://storage.example.com/cards/avatar.webp',
    nullable: true,
  })
  avatarUrl!: string | null;

  @ApiProperty({
    description: 'Card creation timestamp',
    example: '2026-07-24T10:30:00.000Z',
    format: 'date-time',
  })
  createdAt!: Date;
}
