import { ApiProperty } from '@nestjs/swagger';
import {
  IsDateString,
  IsMongoId,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreatePurchaseDto {
  @ApiProperty({ example: '6770dc0c0f1b741658e2f4d0' })
  @IsMongoId()
  @IsNotEmpty()
  item_id: string;

  @ApiProperty({ example: 500 })
  @IsNumber()
  @Type(() => Number)
  @Min(0.0001)
  quantity: number;

  @ApiProperty({ example: 42.5 })
  @IsNumber()
  @Type(() => Number)
  @Min(0.0001)
  buy_price: number;

  @ApiProperty({ example: 'M/S Agro Suppliers', required: false })
  @IsString()
  @IsOptional()
  supplier_name?: string;

  @ApiProperty({ example: '23 Market Road, Barishal', required: false })
  @IsString()
  @IsOptional()
  supplier_address?: string;

  @ApiProperty({ example: 'Full payment via cash', required: false })
  @IsString()
  @IsOptional()
  notes?: string;

  @ApiProperty({ example: '2025-01-05', required: false })
  @IsDateString()
  @IsOptional()
  buying_date?: string;
}
