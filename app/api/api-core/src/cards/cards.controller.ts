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
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiConflictResponse,
} from '@nestjs/swagger';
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

@ApiTags('Cards')
@Controller('cards')
export class CardsController {
  constructor(
    private readonly cardsService: CardsService,
    private readonly storageService: StorageService,
  ) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Create a card',
    description:
      'Creates a new card belonging to the authenticated user. A user may have up to three cards.',
  })
  @ApiCreatedResponse({
    description: 'Card created successfully',
    type: CardResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Request body validation failed',
  })
  @ApiUnauthorizedResponse({
    description: 'Access token is missing or invalid',
  })
  @ApiConflictResponse({
    description: 'The user has reached the card limit',
  })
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
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Get authenticated user cards',
  })
  @ApiOkResponse({
    description: 'Cards returned successfully',
    type: CardResponseDto,
    isArray: true,
  })
  @ApiUnauthorizedResponse({
    description: 'Access token is missing or invalid',
  })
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
  @ApiOperation({
    summary: 'Get a public card',
    description:
      'Returns public card data and blocks. Authentication is not required.',
  })
  @ApiParam({
    name: 'publicId',
    description: 'Public card identifier',
    example: '1eV4l2zFQ9sK',
  })
  @ApiOkResponse({
    description: 'Public card returned successfully',
    type: PublicCardResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Public card was not found',
  })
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
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Get a card by its internal ID',
  })
  @ApiParam({
    name: 'id',
    description: 'Internal card identifier',
    format: 'uuid',
  })
  @ApiOkResponse({
    description: 'Card returned successfully',
    type: CardResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Access token is missing or invalid',
  })
  @ApiNotFoundResponse({
    description: 'Card was not found',
  })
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
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Rename a card',
  })
  @ApiParam({
    name: 'id',
    description: 'Internal card identifier',
    format: 'uuid',
  })
  @ApiOkResponse({
    description: 'Card renamed successfully',
    type: CardResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Request body validation failed',
  })
  @ApiUnauthorizedResponse({
    description: 'Access token is missing or invalid',
  })
  @ApiNotFoundResponse({
    description: 'Card was not found',
  })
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
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Update public card profile',
  })
  @ApiParam({
    name: 'id',
    description: 'Internal card identifier',
    format: 'uuid',
  })
  @ApiOkResponse({
    description: 'Card profile updated successfully',
    type: CardResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Request body validation failed',
  })
  @ApiUnauthorizedResponse({
    description: 'Access token is missing or invalid',
  })
  @ApiNotFoundResponse({
    description: 'Card was not found',
  })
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
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Upload or replace card avatar',
  })
  @ApiParam({
    name: 'id',
    description: 'Internal card identifier',
    format: 'uuid',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'Avatar image',
        },
      },
    },
  })
  @ApiOkResponse({
    description: 'Avatar updated successfully',
    type: CardResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Image is missing or invalid',
  })
  @ApiUnauthorizedResponse({
    description: 'Access token is missing or invalid',
  })
  @ApiNotFoundResponse({
    description: 'Card was not found',
  })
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
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Remove card avatar',
  })
  @ApiParam({
    name: 'id',
    description: 'Internal card identifier',
    format: 'uuid',
  })
  @ApiOkResponse({
    description: 'Avatar removed successfully',
    type: CardResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Access token is missing or invalid',
  })
  @ApiNotFoundResponse({
    description: 'Card was not found',
  })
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
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Delete a card',
  })
  @ApiParam({
    name: 'id',
    description: 'Internal card identifier',
    format: 'uuid',
  })
  @ApiNoContentResponse({
    description: 'Card deleted successfully',
  })
  @ApiUnauthorizedResponse({
    description: 'Access token is missing or invalid',
  })
  @ApiNotFoundResponse({
    description: 'Card was not found',
  })
  async remove(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ): Promise<void> {
    await this.cardsService.remove(request.user.id, id);
  }
}
