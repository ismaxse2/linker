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
} from '@nestjs/common';

import { CardBlocksService } from './card-blocks.service';
import { CreateCardBlockDto } from './dto/create-card-block.dto';
import { UpdateCardBlockDto } from './dto/update-card-block.dto';
import { UpdateCardBlockPositionDto } from './dto/update-card-block-position.dto';

@Controller('cards/:cardId/blocks')
export class CardBlocksController {
  constructor(private readonly cardBlocksService: CardBlocksService) {}

  @Post()
  create(@Param('cardId') cardId: string, @Body() dto: CreateCardBlockDto) {
    const userId = 'user-id';

    return this.cardBlocksService.create(cardId, userId, dto);
  }

  @Get()
  findAll(@Param('cardId') cardId: string) {
    const userId = 'user-id';

    return this.cardBlocksService.findAll(cardId, userId);
  }

  @Get(':blockId')
  findOne(@Param('cardId') cardId: string, @Param('blockId') blockId: string) {
    const userId = 'user-id';

    return this.cardBlocksService.findOne(cardId, blockId, userId);
  }

  @Patch(':blockId')
  update(
    @Param('cardId') cardId: string,
    @Param('blockId') blockId: string,
    @Body() dto: UpdateCardBlockDto,
  ) {
    const userId = 'user-id';

    return this.cardBlocksService.update(cardId, blockId, userId, dto);
  }

  @Patch(':blockId/position')
  updatePosition(
    @Param('cardId') cardId: string,
    @Param('blockId') blockId: string,
    @Body() dto: UpdateCardBlockPositionDto,
  ) {
    const userId = 'user-id';

    return this.cardBlocksService.updatePosition(cardId, blockId, userId, dto);
  }

  @Delete(':blockId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('cardId') cardId: string,
    @Param('blockId') blockId: string,
  ): Promise<void> {
    const userId = 'user-id';

    await this.cardBlocksService.remove(cardId, blockId, userId);
  }
}
