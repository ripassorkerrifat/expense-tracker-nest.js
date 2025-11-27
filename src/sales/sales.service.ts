import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CreateSaleDto } from './dto/create-sale.dto';
import { UpdateSaleDto } from './dto/update-sale.dto';
import { Sale, SaleDocument } from './schemas/sale.schema';
import { Item, ItemDocument } from '../items/schemas/item.schema';
import {
  Purchase,
  PurchaseDocument,
} from '../purchases/schemas/purchase.schema';

@Injectable()
export class SalesService {
  constructor(
    @InjectModel(Sale.name) private readonly saleModel: Model<SaleDocument>,
    @InjectModel(Item.name) private readonly itemModel: Model<ItemDocument>,
    @InjectModel(Purchase.name)
    private readonly purchaseModel: Model<PurchaseDocument>,
  ) {}

  async create(createSaleDto: CreateSaleDto) {
    const itemId = this.toObjectId(createSaleDto.item_id);
    await this.assertItemExists(itemId);

    const metrics = await this.fetchInventoryMetrics(itemId);
    if (metrics.totalPurchasedQty === 0) {
      throw new ConflictException('No purchase record found for this item');
    }
    if (createSaleDto.quantity > metrics.availableStock) {
      throw new ConflictException('Insufficient stock for this sale');
    }

    const payload = {
      ...createSaleDto,
      item_id: itemId,
      sales_date: createSaleDto.sales_date
        ? new Date(createSaleDto.sales_date)
        : undefined,
      total_sale: this.computeTotalSale(
        createSaleDto.quantity,
        createSaleDto.sell_price,
      ),
      profit: this.computeProfit(
        createSaleDto.quantity,
        createSaleDto.sell_price,
        metrics.averageBuyPrice,
      ),
    };

    const sale = new this.saleModel(payload);
    return sale.save();
  }

  async findAll(itemId?: string) {
    const filter: Record<string, unknown> = {};
    if (itemId) {
      filter.item_id = this.toObjectId(itemId);
    }
    return this.saleModel
      .find(filter)
      .sort({ sales_date: -1, created_at: -1 })
      .lean();
  }

  async findOne(id: string) {
    const sale = await this.saleModel.findById(this.toObjectId(id)).lean();
    if (!sale) {
      throw new NotFoundException(`Sale ${id} not found`);
    }
    return sale;
  }

  async update(id: string, updateSaleDto: UpdateSaleDto) {
    const sale = await this.saleModel.findById(this.toObjectId(id));
    if (!sale) {
      throw new NotFoundException(`Sale ${id} not found`);
    }

    const {
      item_id,
      quantity: nextQuantity,
      sell_price: nextSellPrice,
      sales_date,
      buyer_name,
    } = updateSaleDto;

    if (typeof item_id === 'string') {
      sale.item_id = this.toObjectId(item_id);
      await this.assertItemExists(sale.item_id);
    }

    const quantity =
      typeof nextQuantity === 'number' ? nextQuantity : sale.quantity;
    const sellPrice =
      typeof nextSellPrice === 'number' ? nextSellPrice : sale.sell_price;

    const metrics = await this.fetchInventoryMetrics(sale.item_id, sale._id);
    if (metrics.totalPurchasedQty === 0) {
      throw new ConflictException('No purchase record found for this item');
    }
    if (quantity > metrics.availableStock) {
      throw new ConflictException('Insufficient stock for this sale');
    }

    sale.quantity = quantity;
    sale.sell_price = sellPrice;
    sale.sales_date =
      typeof sales_date === 'string'
        ? sales_date
          ? new Date(sales_date)
          : undefined
        : sale.sales_date;
    sale.buyer_name =
      typeof buyer_name === 'string' ? buyer_name : sale.buyer_name;

    sale.total_sale = this.computeTotalSale(sale.quantity, sale.sell_price);
    sale.profit = this.computeProfit(
      sale.quantity,
      sale.sell_price,
      metrics.averageBuyPrice,
    );

    await sale.save();
    return sale.toObject();
  }

  async remove(id: string) {
    const sale = await this.saleModel.findByIdAndDelete(this.toObjectId(id));
    if (!sale) throw new NotFoundException(`Sale ${id} not found`);

    return { deleted: true };
  }

  //// utility functions ////

  /// convert string to ObjectId ///
  private toObjectId(id: string) {
    if (!Types.ObjectId.isValid(id))
      throw new BadRequestException('Invalid identifier');
    return new Types.ObjectId(id);
  }

  /// compute total sale ///
  private computeTotalSale(quantity: number, sellPrice: number) {
    return Number((quantity * sellPrice).toFixed(2));
  }

  /// compute profit ///
  private computeProfit(
    quantity: number,
    sellPrice: number,
    averageBuyPrice: number,
  ) {
    return Number(((sellPrice - averageBuyPrice) * quantity).toFixed(2));
  }

  /// assert item exists ///
  private async assertItemExists(id: Types.ObjectId) {
    const exists = await this.itemModel.exists({ _id: id });
    if (!exists) throw new NotFoundException(`Item ${id.toString()} not found`);
  }

  /// fetch inventory metrics ///
  private async fetchInventoryMetrics(
    itemId: Types.ObjectId,
    excludeSaleId?: Types.ObjectId,
  ) {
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

    const salesMatch: Record<string, unknown> = { item_id: itemId };
    if (excludeSaleId) {
      salesMatch._id = { $ne: excludeSaleId };
    }

    const [salesStats] = await this.saleModel.aggregate<{
      totalQuantity: number;
    }>([
      { $match: salesMatch },
      {
        $group: {
          _id: null,
          totalQuantity: { $sum: '$quantity' },
        },
      },
    ]);

    const totalPurchasedQty = purchaseStats?.totalQuantity ?? 0;
    const totalPurchaseCost = purchaseStats?.totalCost ?? 0;
    const totalSoldQty = salesStats?.totalQuantity ?? 0;
    const availableStock = totalPurchasedQty - totalSoldQty;
    const averageBuyPrice =
      totalPurchasedQty > 0 ? totalPurchaseCost / totalPurchasedQty : 0;

    return { totalPurchasedQty, availableStock, averageBuyPrice };
  }
}
