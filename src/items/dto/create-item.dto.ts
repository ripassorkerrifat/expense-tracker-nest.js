import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateItemDto {
  @ApiProperty({ example: 'dhan' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'kg', required: false, default: 'kg' })
  @IsString()
  @IsOptional()
  unit?: string;

  @ApiProperty({ example: 52.65, required: false })
  @IsNumber()
  @Type(() => Number)
  @Min(0)
  @IsOptional()
  market_price?: number;
}
