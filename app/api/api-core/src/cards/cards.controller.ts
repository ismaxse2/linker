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
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { CardsService } from './cards.service';
import { CreateCardDto } from './dto/create-card.dto';
import { UpdateCardDto } from './dto/update-card.dto';
import { UpdateCardProfileDto } from './dto/update-card-profile.dto';
import { CardResponseDto } from './dto/card-response.dto';
import { PublicCardResponseDto } from './dto/public-card-response.dto';
import { CardMapper } from './mappers/card.mapper';
import { FileInterceptor } from '@nestjs/platform-express';
import { StorageService } from '../storage/storage.service';

@Controller('cards')
export class CardsController {
  constructor(
    private readonly cardsService: CardsService,
    private readonly storageService: StorageService,
  ) {}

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

    const avatarUrl = card.avatarKey
      ? this.storageService.getPublicUrl(card.avatarKey)
      : null;

    return CardMapper.toPublicResponse(card, avatarUrl);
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

  @Patch(':id/profile')
  async updateProfile(
    @Param('id') id: string,
    @Body() updateCardProfileDto: UpdateCardProfileDto,
  ): Promise<CardResponseDto> {
    const card = await this.cardsService.updateProfile(
      id,
      'user-id',
      updateCardProfileDto,
    );

    return CardMapper.toResponse(card);
  }

  @Patch(':id/avatar')
  @UseInterceptors(FileInterceptor('file'))
  async updateAvatar(
    @Param('id') id: string,
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<CardResponseDto> {
    if (!file) {
      throw new BadRequestException('Image file is required');
    }

    const card = await this.cardsService.updateAvatar(
      id,
      'user-id',
      file.buffer,
    );

    const avatarUrl = card.avatarKey
      ? this.storageService.getPublicUrl(card.avatarKey)
      : null;

    return CardMapper.toResponse(card, avatarUrl);
  }

  @Delete(':id/avatar')
  async removeAvatar(@Param('id') id: string): Promise<CardResponseDto> {
    const card = await this.cardsService.removeAvatar(id, 'user-id');

    return CardMapper.toResponse(card, null);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string): Promise<void> {
    await this.cardsService.remove('user-id', id);
  }
}
