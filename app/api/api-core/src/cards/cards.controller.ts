import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import express from 'express';

import { JwtAuthGuard } from '../auth/jwt/jwt-auth.guard';
import * as jwtStrategy from '../auth/jwt/jwt.strategy';
import { StorageService } from '../storage/storage.service';
import { CardsService } from './cards.service';
import { CardResponseDto } from './dto/card-response.dto';
import { CreateCardDto } from './dto/create-card.dto';
import { PublicCardResponseDto } from './dto/public-card-response.dto';
import { UpdateCardProfileDto } from './dto/update-card-profile.dto';
import { UpdateCardDto } from './dto/update-card.dto';
import { CardMapper } from './mappers/card.mapper';

type AuthenticatedRequest = express.Request & {
  user: jwtStrategy.AuthenticatedUser;
};

@Controller('cards')
export class CardsController {
  constructor(
    private readonly cardsService: CardsService,
    private readonly storageService: StorageService,
  ) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  async create(
    @Req() request: AuthenticatedRequest,
    @Body() createCardDto: CreateCardDto,
  ): Promise<CardResponseDto> {
    const card = await this.cardsService.create(request.user.id, createCardDto);

    const avatarUrl = card.avatarKey
      ? this.storageService.getPublicUrl(card.avatarKey)
      : null;

    return CardMapper.toResponse(card, avatarUrl);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  async findAll(
    @Req() request: AuthenticatedRequest,
  ): Promise<CardResponseDto[]> {
    const cards = await this.cardsService.findAll(request.user.id);

    return cards.map((card) => {
      const avatarUrl = card.avatarKey
        ? this.storageService.getPublicUrl(card.avatarKey)
        : null;

      return CardMapper.toResponse(card, avatarUrl);
    });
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
  @UseGuards(JwtAuthGuard)
  async findOne(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ): Promise<CardResponseDto> {
    const card = await this.cardsService.findOne(request.user.id, id);

    const avatarUrl = card.avatarKey
      ? this.storageService.getPublicUrl(card.avatarKey)
      : null;

    return CardMapper.toResponse(card, avatarUrl);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  async update(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() updateCardDto: UpdateCardDto,
  ): Promise<CardResponseDto> {
    const card = await this.cardsService.update(
      request.user.id,
      id,
      updateCardDto,
    );

    const avatarUrl = card.avatarKey
      ? this.storageService.getPublicUrl(card.avatarKey)
      : null;

    return CardMapper.toResponse(card, avatarUrl);
  }

  @Patch(':id/profile')
  @UseGuards(JwtAuthGuard)
  async updateProfile(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() updateCardProfileDto: UpdateCardProfileDto,
  ): Promise<CardResponseDto> {
    const card = await this.cardsService.updateProfile(
      id,
      request.user.id,
      updateCardProfileDto,
    );

    const avatarUrl = card.avatarKey
      ? this.storageService.getPublicUrl(card.avatarKey)
      : null;

    return CardMapper.toResponse(card, avatarUrl);
  }

  @Patch(':id/avatar')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('file'))
  async updateAvatar(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<CardResponseDto> {
    if (!file) {
      throw new BadRequestException('Image file is required');
    }

    const card = await this.cardsService.updateAvatar(
      id,
      request.user.id,
      file.buffer,
    );

    const avatarUrl = card.avatarKey
      ? this.storageService.getPublicUrl(card.avatarKey)
      : null;

    return CardMapper.toResponse(card, avatarUrl);
  }

  @Delete(':id/avatar')
  @UseGuards(JwtAuthGuard)
  async removeAvatar(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ): Promise<CardResponseDto> {
    const card = await this.cardsService.removeAvatar(id, request.user.id);

    return CardMapper.toResponse(card, null);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ): Promise<void> {
    await this.cardsService.remove(request.user.id, id);
  }
}
