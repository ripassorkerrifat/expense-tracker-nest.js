import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { Item } from '../../items/schemas/item.schema';

export type PurchaseDocument = HydratedDocument<Purchase>;

@Schema({
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  versionKey: false,
  toJSON: { virtuals: true },
})
export class Purchase {
  @Prop({ type: Types.ObjectId, ref: Item.name, required: true })
  item_id: Types.ObjectId;

  @Prop({ type: Number, required: true, min: 0 })
  quantity: number;

  @Prop({ type: Number, required: true, min: 0 })
  buy_price: number;

  @Prop({ type: Number, required: true, min: 0 })
  total_cost: number;

  @Prop({ trim: true })
  supplier_name?: string;

  @Prop({ trim: true })
  supplier_address?: string;

  @Prop({ trim: true })
  notes?: string;

  @Prop({ type: Date })
  buying_date?: Date;
}

export const PurchaseSchema = SchemaFactory.createForClass(Purchase);
