import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CreatePurchaseDto } from './dto/create-purchase.dto';
import { UpdatePurchaseDto } from './dto/update-purchase.dto';
import { Purchase, PurchaseDocument } from './schemas/purchase.schema';
import { Item, ItemDocument } from '../items/schemas/item.schema';
import { Sale, SaleDocument } from '../sales/schemas/sale.schema';

@Injectable()
export class PurchasesService {
  constructor(
    @InjectModel(Purchase.name)
    private readonly purchaseModel: Model<PurchaseDocument>,
    @InjectModel(Item.name) private readonly itemModel: Model<ItemDocument>,
    @InjectModel(Sale.name) private readonly saleModel: Model<SaleDocument>,
  ) {}

  async create(createPurchaseDto: CreatePurchaseDto) {
    const itemId = this.toObjectId(createPurchaseDto.item_id);
    await this.assertItemExists(itemId);

    const payload = {
      ...createPurchaseDto,
      item_id: itemId,
      buying_date: createPurchaseDto.buying_date
        ? new Date(createPurchaseDto.buying_date)
        : undefined,
      total_cost: this.computeTotalCost(
        createPurchaseDto.quantity,
        createPurchaseDto.buy_price,
      ),
    };

    const purchase = new this.purchaseModel(payload);
    return purchase.save();
  }

  async findAll(itemId?: string) {
    const filter: Record<string, unknown> = {};
    if (itemId) {
      filter.item_id = this.toObjectId(itemId);
    }
    return this.purchaseModel
      .find(filter)
      .sort({ buying_date: -1, created_at: -1 })
      .lean();
  }

  async findOne(id: string) {
    const purchase = await this.purchaseModel
      .findById(this.toObjectId(id))
      .lean();
    if (!purchase) {
      throw new NotFoundException(`Purchase ${id} not found`);
    }
    return purchase;
  }

  async update(id: string, updatePurchaseDto: UpdatePurchaseDto) {
    const purchase = await this.purchaseModel.findById(this.toObjectId(id));
    if (!purchase) {
      throw new NotFoundException(`Purchase ${id} not found`);
    }

    const {
      item_id,
      quantity,
      buy_price,
      supplier_name,
      supplier_address,
      notes,
      buying_date,
    } = updatePurchaseDto;

    if (typeof item_id === 'string') {
      purchase.item_id = this.toObjectId(item_id);
      await this.assertItemExists(purchase.item_id);
    }

    const shouldUpdateQuantity = typeof quantity === 'number';
    const shouldUpdateBuyPrice = typeof buy_price === 'number';

    if (shouldUpdateQuantity) {
      purchase.quantity = quantity;
    }

    if (shouldUpdateBuyPrice) {
      purchase.buy_price = buy_price;
    }

    if (shouldUpdateQuantity || shouldUpdateBuyPrice) {
      purchase.total_cost = this.computeTotalCost(
        purchase.quantity,
        purchase.buy_price,
      );
    }

    if (typeof supplier_name === 'string') {
      purchase.supplier_name = supplier_name;
    }

    if (typeof supplier_address === 'string') {
      purchase.supplier_address = supplier_address;
    }

    if (typeof notes === 'string') {
      purchase.notes = notes;
    }

    if (typeof buying_date === 'string') {
      purchase.buying_date = buying_date ? new Date(buying_date) : undefined;
    }

    await purchase.save();
    return purchase.toObject();
  }

  async remove(id: string) {
    const purchase = await this.purchaseModel.findById(this.toObjectId(id));
    if (!purchase) {
      throw new NotFoundException(`Purchase ${id} not found`);
    }

    await this.ensurePurchaseCanBeRemoved(purchase);
    await purchase.deleteOne();
    return { deleted: true };
  }

  private computeTotalCost(quantity: number, buyPrice: number) {
    return Number((quantity * buyPrice).toFixed(2));
  }

  private toObjectId(id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid identifier');
    }
    return new Types.ObjectId(id);
  }

  private async assertItemExists(id: Types.ObjectId) {
    const exists = await this.itemModel.exists({ _id: id });
    if (!exists) {
      throw new NotFoundException(`Item ${id.toString()} not found`);
    }
  }

  private async ensurePurchaseCanBeRemoved(purchase: PurchaseDocument) {
    const [totals] = await this.saleModel.aggregate<{ soldQty: number }>([
      { $match: { item_id: purchase.item_id } },
      {
        $group: {
          _id: null,
          soldQty: { $sum: '$quantity' },
        },
      },
    ]);

    const soldQty = totals?.soldQty ?? 0;

    const [purchaseTotals] = await this.purchaseModel.aggregate<{
      qty: number;
    }>([
      { $match: { item_id: purchase.item_id } },
      {
        $group: {
          _id: null,
          qty: { $sum: '$quantity' },
        },
      },
    ]);

    const totalPurchasedQty = purchaseTotals?.qty ?? 0;
    const remainingAfterRemoval = totalPurchasedQty - purchase.quantity;

    if (soldQty > remainingAfterRemoval) {
      throw new ConflictException(
        'Unable to delete purchase because related sales would exceed available stock.',
      );
    }
  }
}
