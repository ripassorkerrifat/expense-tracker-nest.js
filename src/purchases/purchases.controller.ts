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
import { PurchasesService } from './purchases.service';
import { CreatePurchaseDto } from './dto/create-purchase.dto';
import { UpdatePurchaseDto } from './dto/update-purchase.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('Purchases')
@ApiCookieAuth('access_token')
@Controller('purchases')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'super_admin')
export class PurchasesController {
  constructor(private readonly purchasesService: PurchasesService) {}

  @Post()
  @ApiOperation({ summary: 'Record a new purchase for an item' })
  create(@Body() createPurchaseDto: CreatePurchaseDto) {
    return this.purchasesService.create(createPurchaseDto);
  }

  @Get()
  @ApiOperation({ summary: 'List purchases, optionally filtered by itemId' })
  @ApiQuery({
    name: 'itemId',
    required: false,
    description: 'Filter purchases by item id',
  })
  findAll(@Query('itemId') itemId?: string) {
    return this.purchasesService.findAll(itemId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a purchase by id' })
  findOne(@Param('id') id: string) {
    return this.purchasesService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updatePurchaseDto: UpdatePurchaseDto,
  ) {
    return this.purchasesService.update(id, updatePurchaseDto);
  }

  @Delete(':id')
  @Roles('super_admin')
  @ApiOperation({
    summary: 'Delete a purchase record (super_admin only)',
  })
  remove(@Param('id') id: string) {
    return this.purchasesService.remove(id);
  }
}
