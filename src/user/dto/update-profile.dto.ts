import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, MaxLength, IsOptional } from 'class-validator';

export class UpdateProfileDto {
  @ApiProperty({
    example: 'Abdul',
    description: 'First name of the user',
    required: false,
  })
  @IsString()
  @IsOptional()
  @IsNotEmpty({ message: 'first_name should not be empty' })
  @MaxLength(50, {
    message: 'first_name must be shorter than or equal to 50 characters',
  })
  first_name?: string;

  @ApiProperty({
    example: 'Karim',
    description: 'Last name of the user',
    required: false,
  })
  @IsString()
  @IsOptional()
  @IsNotEmpty({ message: 'last_name should not be empty' })
  @MaxLength(50, {
    message: 'last_name must be shorter than or equal to 50 characters',
  })
  last_name?: string;
}
