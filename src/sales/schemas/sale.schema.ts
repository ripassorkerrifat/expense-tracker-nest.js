import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { Item } from '../../items/schemas/item.schema';

export type SaleDocument = HydratedDocument<Sale>;

@Schema({
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  versionKey: false,
  toJSON: { virtuals: true },
})
export class Sale {
  @Prop({ type: Types.ObjectId, ref: Item.name, required: true })
  item_id: Types.ObjectId;

  @Prop({ type: Number, required: true, min: 0 })
  quantity: number;

  @Prop({ type: Number, required: true, min: 0 })
  sell_price: number;

  @Prop({ type: Number, required: true, min: 0 })
  total_sale: number;

  @Prop({ type: Number, required: true })
  profit: number;

  @Prop({ trim: true })
  buyer_name?: string;

  @Prop({ type: Date })
  sales_date?: Date;
}

export const SaleSchema = SchemaFactory.createForClass(Sale);
