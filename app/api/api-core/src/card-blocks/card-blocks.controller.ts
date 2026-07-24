import {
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
  UseGuards,
} from '@nestjs/common';
import express from 'express';

import { JwtAuthGuard } from '../auth/jwt/jwt-auth.guard';
import * as jwtStrategy from '../auth/jwt/jwt.strategy';
import { CardBlocksService } from './card-blocks.service';
import { CreateCardBlockDto } from './dto/create-card-block.dto';
import { UpdateCardBlockDto } from './dto/update-card-block.dto';
import { UpdateCardBlockPositionDto } from './dto/update-card-block-position.dto';

type AuthenticatedRequest = express.Request & {
  user: jwtStrategy.AuthenticatedUser;
};

@Controller('cards/:cardId/blocks')
@UseGuards(JwtAuthGuard)
export class CardBlocksController {
  constructor(private readonly cardBlocksService: CardBlocksService) {}

  @Post()
  create(
    @Req() request: AuthenticatedRequest,
    @Param('cardId') cardId: string,
    @Body() dto: CreateCardBlockDto,
  ) {
    return this.cardBlocksService.create(cardId, request.user.id, dto);
  }

  @Get()
  findAll(
    @Req() request: AuthenticatedRequest,
    @Param('cardId') cardId: string,
  ) {
    return this.cardBlocksService.findAll(cardId, request.user.id);
  }

  @Get(':blockId')
  findOne(
    @Req() request: AuthenticatedRequest,
    @Param('cardId') cardId: string,
    @Param('blockId') blockId: string,
  ) {
    return this.cardBlocksService.findOne(cardId, blockId, request.user.id);
  }

  @Patch(':blockId')
  update(
    @Req() request: AuthenticatedRequest,
    @Param('cardId') cardId: string,
    @Param('blockId') blockId: string,
    @Body() dto: UpdateCardBlockDto,
  ) {
    return this.cardBlocksService.update(cardId, blockId, request.user.id, dto);
  }

  @Patch(':blockId/position')
  updatePosition(
    @Req() request: AuthenticatedRequest,
    @Param('cardId') cardId: string,
    @Param('blockId') blockId: string,
    @Body() dto: UpdateCardBlockPositionDto,
  ) {
    return this.cardBlocksService.updatePosition(
      cardId,
      blockId,
      request.user.id,
      dto,
    );
  }

  @Delete(':blockId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Req() request: AuthenticatedRequest,
    @Param('cardId') cardId: string,
    @Param('blockId') blockId: string,
  ): Promise<void> {
    await this.cardBlocksService.remove(cardId, blockId, request.user.id);
  }
}
