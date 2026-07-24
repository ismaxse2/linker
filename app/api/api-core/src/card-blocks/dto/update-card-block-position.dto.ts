import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Min } from 'class-validator';

export class UpdateCardBlockPositionDto {
  @ApiProperty({
    description: 'New zero-based block position',
    example: 2,
    minimum: 0,
  })
  @IsInt()
  @Min(0)
  position!: number;
}
