import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import { CardsService } from './cards.service';
import { CreateCardDto } from './dto/create-card.dto';
import { UpdateCardDto } from './dto/update-card.dto';
import { CardResponseDto } from './dto/card-response.dto';
import { PublicCardResponseDto } from './dto/public-card-response.dto';
import { CardMapper } from './mappers/card.mapper';

@Controller('cards')
export class CardsController {
  constructor(private readonly cardsService: CardsService) {}

  @Post()
  async create(@Body() createCardDto: CreateCardDto): Promise<CardResponseDto> {
    const card = await this.cardsService.create('user-id', createCardDto);
    return CardMapper.toResponse(card);
  }

  @Get()
  async findAll(): Promise<CardResponseDto[]> {
    const cards = await this.cardsService.findAll('user-id');

    return cards.map((card) => CardMapper.toResponse(card));
  }

  @Get('public/:publicId')
  async findByPublicId(
    @Param('publicId') publicId: string,
  ): Promise<PublicCardResponseDto> {
    const card = await this.cardsService.findByPublicId(publicId);

    return CardMapper.toPublicResponse(card);
  }

  @Get(':id')
  async findOne(@Param('id') id: string): Promise<CardResponseDto> {
    const card = await this.cardsService.findOne('user-id', id);

    return CardMapper.toResponse(card);
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() updateCardDto: UpdateCardDto,
  ): Promise<CardResponseDto> {
    const card = await this.cardsService.update('user-id', id, updateCardDto);

    return CardMapper.toResponse(card);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string): Promise<void> {
    await this.cardsService.remove('user-id', id);
  }
}
