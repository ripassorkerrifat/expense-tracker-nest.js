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

export class CreateSaleDto {
  @ApiProperty({ example: '6770dc0c0f1b741658e2f4d0' })
  @IsMongoId()
  @IsNotEmpty()
  item_id: string;

  @ApiProperty({ example: 150 })
  @IsNumber()
  @Type(() => Number)
  @Min(0.0001)
  quantity: number;

  @ApiProperty({ example: 68.75 })
  @IsNumber()
  @Type(() => Number)
  @Min(0.0001)
  sell_price: number;

  @ApiProperty({ example: 'Rahim Traders', required: false })
  @IsString()
  @IsOptional()
  buyer_name?: string;

  @ApiProperty({ example: '2025-02-01', required: false })
  @IsDateString()
  @IsOptional()
  sales_date?: string;
}
