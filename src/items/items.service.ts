import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CreateItemDto } from './dto/create-item.dto';
import { UpdateItemDto } from './dto/update-item.dto';
import { Item, ItemDocument } from './schemas/item.schema';
import {
  Purchase,
  PurchaseDocument,
} from '../purchases/schemas/purchase.schema';
import { Sale, SaleDocument } from '../sales/schemas/sale.schema';

@Injectable()
export class ItemsService {
  constructor(
    @InjectModel(Item.name) private readonly itemModel: Model<ItemDocument>,
    @InjectModel(Purchase.name)
    private readonly purchaseModel: Model<PurchaseDocument>,
    @InjectModel(Sale.name) private readonly saleModel: Model<SaleDocument>,
  ) {}

  async create(createItemDto: CreateItemDto) {
    const payload = {
      ...createItemDto,
      unit: (createItemDto.unit ?? 'kg').trim(),
    };
    const item = new this.itemModel(payload);
    return item.save();
  }

  async findAll(includeMetrics = false) {
    const items = await this.itemModel.find().sort({ created_at: -1 }).lean();
    if (!includeMetrics) return items;

    return Promise.all(
      items.map(async (item) => ({
        ...item,
        metrics: await this.buildMetrics(
          new Types.ObjectId(item._id),
          item.market_price ?? 0,
        ),
      })),
    );
  }

  async findOne(id: string, includeMetrics = true) {
    const item = await this.itemModel.findById(this.toObjectId(id)).lean();
    if (!item) {
      throw new NotFoundException(`Item ${id} not found`);
    }

    if (!includeMetrics) return item;

    return {
      ...item,
      metrics: await this.buildMetrics(
        new Types.ObjectId(item._id),
        item.market_price ?? 0,
      ),
    };
  }

  async update(id: string, updateItemDto: UpdateItemDto) {
    if (updateItemDto.name)
      updateItemDto.name = updateItemDto.name.trim().toLowerCase();
    if (updateItemDto.unit) updateItemDto.unit = updateItemDto.unit.trim();

    const item = await this.itemModel
      .findByIdAndUpdate(this.toObjectId(id), updateItemDto, {
        new: true,
        runValidators: true,
      })
      .lean();

    if (!item) throw new NotFoundException(`Item ${id} not found`);

    return item;
  }

  async remove(id: string) {
    const deleted = await this.itemModel
      .findByIdAndDelete(this.toObjectId(id))
      .lean();
    if (!deleted) throw new NotFoundException(`Item ${id} not found`);
    return deleted;
  }

  //// utility functions ////

  /// fetch inventory metrics for an item ///
  async metrics(id: string) {
    const item = await this.itemModel.findById(this.toObjectId(id)).lean();
    if (!item) throw new NotFoundException(`Item ${id} not found`);
    return this.buildMetrics(
      new Types.ObjectId(item._id),
      item.market_price ?? 0,
    );
  }

  /// convert string to ObjectId ///
  private toObjectId(id: string) {
    if (!Types.ObjectId.isValid(id))
      throw new BadRequestException('Invalid identifier');
    return new Types.ObjectId(id);
  }

  /// build inventory metrics for an item ///
  private async buildMetrics(itemId: Types.ObjectId, marketPrice: number) {
    const [purchaseStats] = await this.purchaseModel.aggregate<{
      totalQuantity: number;
      totalCost: number;
    }>([
      { $match: { item_id: itemId } },
      {
        $group: {
          _id: null,
          totalQuantity: { $sum: '$quantity' },
          totalCost: { $sum: '$total_cost' },
        },
      },
    ]);

    const [salesStats] = await this.saleModel.aggregate<{
      totalQuantity: number;
      totalSale: number;
      totalProfit: number;
    }>([
      { $match: { item_id: itemId } },
      {
        $group: {
          _id: null,
          totalQuantity: { $sum: '$quantity' },
          totalSale: { $sum: '$total_sale' },
          totalProfit: { $sum: '$profit' },
        },
      },
    ]);

    const totalPurchasedQty = purchaseStats?.totalQuantity ?? 0;
    const totalPurchaseCost = purchaseStats?.totalCost ?? 0;
    const totalSoldQty = salesStats?.totalQuantity ?? 0;
    const totalSalesValue = salesStats?.totalSale ?? 0;
    const realizedProfit = salesStats?.totalProfit ?? 0;

    const currentStock = totalPurchasedQty - totalSoldQty;
    const averageBuyPrice =
      totalPurchasedQty > 0 ? totalPurchaseCost / totalPurchasedQty : 0;
    const averageSellPrice =
      totalSoldQty > 0 ? totalSalesValue / totalSoldQty : 0;
    const totalStockValue = currentStock * (marketPrice || averageBuyPrice);

    return {
      total_purchased_qty: totalPurchasedQty,
      total_purchase_cost: totalPurchaseCost,
      total_sold_qty: totalSoldQty,
      total_sales_value: totalSalesValue,
      current_stock: currentStock,
      average_buy_price: Number(averageBuyPrice.toFixed(4)),
      average_sell_price: Number(averageSellPrice.toFixed(4)),
      total_stock_value: Number(totalStockValue.toFixed(2)),
      realized_profit: Number(realizedProfit.toFixed(2)),
    };
  }
}
