import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ItemDocument = HydratedDocument<Item>;

@Schema({
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  versionKey: false,
  toJSON: { virtuals: true },
})
export class Item {
  @Prop({ required: true, trim: true, lowercase: true, unique: true })
  name: string;

  @Prop({ required: true, default: 'kg', trim: true })
  unit: string;

  @Prop({ type: Number, default: 0, min: 0 })
  market_price: number;
}

export const ItemSchema = SchemaFactory.createForClass(Item);
ItemSchema.index({ name: 1 }, { unique: true });
