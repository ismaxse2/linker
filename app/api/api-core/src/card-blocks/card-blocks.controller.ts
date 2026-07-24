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
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import express from 'express';

import { JwtAuthGuard } from '../auth/jwt/jwt-auth.guard';
import * as jwtStrategy from '../auth/jwt/jwt.strategy';
import { CardBlocksService } from './card-blocks.service';
import { CardBlockResponseDto } from './dto/card-block-response.dto';
import { CreateCardBlockDto } from './dto/create-card-block.dto';
import { UpdateCardBlockDto } from './dto/update-card-block.dto';
import { UpdateCardBlockPositionDto } from './dto/update-card-block-position.dto';

type AuthenticatedRequest = express.Request & {
  user: jwtStrategy.AuthenticatedUser;
};

@ApiTags('Card blocks')
@ApiBearerAuth('access-token')
@ApiUnauthorizedResponse({
  description: 'Access token is missing or invalid',
})
@ApiParam({
  name: 'cardId',
  description: 'Parent card identifier',
  format: 'uuid',
})
@Controller('cards/:cardId/blocks')
@UseGuards(JwtAuthGuard)
export class CardBlocksController {
  constructor(private readonly cardBlocksService: CardBlocksService) {}

  @Post()
  @ApiOperation({
    summary: 'Create a card block',
  })
  @ApiCreatedResponse({
    description: 'Block created successfully',
    type: CardBlockResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Request body validation failed',
  })
  @ApiNotFoundResponse({
    description: 'Card was not found',
  })
  @ApiConflictResponse({
    description: 'Card has reached the block limit',
  })
  create(
    @Req() request: AuthenticatedRequest,
    @Param('cardId') cardId: string,
    @Body() dto: CreateCardBlockDto,
  ): Promise<CardBlockResponseDto> {
    return this.cardBlocksService.create(cardId, request.user.id, dto);
  }

  @Get()
  @ApiOperation({
    summary: 'Get all card blocks',
  })
  @ApiOkResponse({
    description: 'Blocks returned in position order',
    type: CardBlockResponseDto,
    isArray: true,
  })
  @ApiNotFoundResponse({
    description: 'Card was not found',
  })
  findAll(
    @Req() request: AuthenticatedRequest,
    @Param('cardId') cardId: string,
  ): Promise<CardBlockResponseDto[]> {
    return this.cardBlocksService.findAll(cardId, request.user.id);
  }

  @Get(':blockId')
  @ApiOperation({
    summary: 'Get one card block',
  })
  @ApiParam({
    name: 'blockId',
    description: 'Block identifier',
    format: 'uuid',
  })
  @ApiOkResponse({
    description: 'Block returned successfully',
    type: CardBlockResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Card or block was not found',
  })
  findOne(
    @Req() request: AuthenticatedRequest,
    @Param('cardId') cardId: string,
    @Param('blockId') blockId: string,
  ): Promise<CardBlockResponseDto> {
    return this.cardBlocksService.findOne(cardId, blockId, request.user.id);
  }

  @Patch(':blockId')
  @ApiOperation({
    summary: 'Update card block data',
    description: 'The block type cannot be changed.',
  })
  @ApiParam({
    name: 'blockId',
    description: 'Block identifier',
    format: 'uuid',
  })
  @ApiOkResponse({
    description: 'Block updated successfully',
    type: CardBlockResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Request validation failed or block type was changed',
  })
  @ApiNotFoundResponse({
    description: 'Card or block was not found',
  })
  update(
    @Req() request: AuthenticatedRequest,
    @Param('cardId') cardId: string,
    @Param('blockId') blockId: string,
    @Body() dto: UpdateCardBlockDto,
  ): Promise<CardBlockResponseDto> {
    return this.cardBlocksService.update(cardId, blockId, request.user.id, dto);
  }

  @Patch(':blockId/position')
  @ApiOperation({
    summary: 'Move a card block',
  })
  @ApiParam({
    name: 'blockId',
    description: 'Block identifier',
    format: 'uuid',
  })
  @ApiOkResponse({
    description: 'Block position updated successfully',
    type: CardBlockResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Position must be a non-negative integer',
  })
  @ApiNotFoundResponse({
    description: 'Card or block was not found',
  })
  updatePosition(
    @Req() request: AuthenticatedRequest,
    @Param('cardId') cardId: string,
    @Param('blockId') blockId: string,
    @Body() dto: UpdateCardBlockPositionDto,
  ): Promise<CardBlockResponseDto> {
    return this.cardBlocksService.updatePosition(
      cardId,
      blockId,
      request.user.id,
      dto,
    );
  }

  @Delete(':blockId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete a card block',
  })
  @ApiParam({
    name: 'blockId',
    description: 'Block identifier',
    format: 'uuid',
  })
  @ApiNoContentResponse({
    description: 'Block deleted successfully',
  })
  @ApiNotFoundResponse({
    description: 'Card or block was not found',
  })
  async remove(
    @Req() request: AuthenticatedRequest,
    @Param('cardId') cardId: string,
    @Param('blockId') blockId: string,
  ): Promise<void> {
    await this.cardBlocksService.remove(cardId, blockId, request.user.id);
  }
}
