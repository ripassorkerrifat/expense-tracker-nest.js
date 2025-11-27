import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ItemsService } from './items.service';
import { CreateItemDto } from './dto/create-item.dto';
import { UpdateItemDto } from './dto/update-item.dto';

@ApiTags('Items')
@Controller('items')
export class ItemsController {
  constructor(private readonly itemsService: ItemsService) {}

  @Post()
  create(@Body() createItemDto: CreateItemDto) {
    return this.itemsService.create(createItemDto);
  }

  @Get()
  findAll(@Query('includeMetrics') includeMetrics?: string) {
    return this.itemsService.findAll(includeMetrics === 'true');
  }

  @Get(':id')
  findOne(
    @Param('id') id: string,
    @Query('includeMetrics') includeMetrics?: string,
  ) {
    return this.itemsService.findOne(id, includeMetrics !== 'false');
  }

  @Get(':id/metrics')
  metrics(@Param('id') id: string) {
    return this.itemsService.metrics(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateItemDto: UpdateItemDto) {
    return this.itemsService.update(id, updateItemDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.itemsService.remove(id);
  }
}
