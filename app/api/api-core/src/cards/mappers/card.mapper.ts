import { CardResponseDto } from '../dto/card-response.dto';
import { PublicCardResponseDto } from '../dto/public-card-response.dto';
import { Card } from '../entities/card.entity';

export class CardMapper {
  static toResponse(card: Card): CardResponseDto {
    return {
      id: card.id,
      publicId: card.publicId,
      name: card.name,
      createdAt: card.createdAt,
    };
  }

  static toPublicResponse(card: Card): PublicCardResponseDto {
    return {
      publicId: card.publicId,
      name: card.name,
      createdAt: card.createdAt,
    };
  }
}
