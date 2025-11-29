import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { ItemsService } from './items.service';
import { CreateItemDto } from './dto/create-item.dto';
import { UpdateItemDto } from './dto/update-item.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('Items')
@ApiCookieAuth('access_token')
@Controller('items')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'super_admin')
export class ItemsController {
  constructor(private readonly itemsService: ItemsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new commodity item' })
  create(@Body() createItemDto: CreateItemDto) {
    return this.itemsService.create(createItemDto);
  }

  @Get()
  @ApiOperation({ summary: 'List all items, optionally with metrics' })
  @ApiQuery({
    name: 'includeMetrics',
    required: false,
    example: 'true',
    description: 'Set to true to include stock & pricing metrics',
  })
  findAll(@Query('includeMetrics') includeMetrics?: string) {
    return this.itemsService.findAll(includeMetrics === 'true');
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single item by id' })
  findOne(
    @Param('id') id: string,
    @Query('includeMetrics') includeMetrics?: string,
  ) {
    return this.itemsService.findOne(id, includeMetrics !== 'false');
  }

  @Get(':id/metrics')
  @ApiOperation({
    summary: 'Get metrics (stock, avg prices, profit) for an item',
  })
  metrics(@Param('id') id: string) {
    return this.itemsService.metrics(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateItemDto: UpdateItemDto) {
    return this.itemsService.update(id, updateItemDto);
  }

  @Delete(':id')
  @Roles('super_admin')
  @ApiOperation({
    summary: 'Delete an item (super_admin only)',
  })
  remove(@Param('id') id: string) {
    return this.itemsService.remove(id);
  }
}
