import { IsInt, Min } from 'class-validator';

export class UpdateCardBlockPositionDto {
  @IsInt()
  @Min(0)
  position!: number;
}
