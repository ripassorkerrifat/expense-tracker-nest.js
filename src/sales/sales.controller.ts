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
import { SalesService } from './sales.service';
import { CreateSaleDto } from './dto/create-sale.dto';
import { UpdateSaleDto } from './dto/update-sale.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('Sales')
@ApiCookieAuth('access_token')
@Controller('sales')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'super_admin')
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Post()
  @ApiOperation({ summary: 'Record a new sale for an item' })
  create(@Body() createSaleDto: CreateSaleDto) {
    return this.salesService.create(createSaleDto);
  }

  @Get()
  @ApiOperation({ summary: 'List sales, optionally filtered by itemId' })
  @ApiQuery({
    name: 'itemId',
    required: false,
    description: 'Filter sales by item id',
  })
  findAll(@Query('itemId') itemId?: string) {
    return this.salesService.findAll(itemId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a sale by id' })
  findOne(@Param('id') id: string) {
    return this.salesService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateSaleDto: UpdateSaleDto) {
    return this.salesService.update(id, updateSaleDto);
  }

  @Delete(':id')
  @Roles('super_admin')
  @ApiOperation({
    summary: 'Delete a sale record (super_admin only)',
  })
  remove(@Param('id') id: string) {
    return this.salesService.remove(id);
  }
}
