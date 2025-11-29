import {
  IsString,
  IsEmail,
  IsNotEmpty,
  MinLength,
  MaxLength,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RegisterUserDto {
  @ApiProperty({ example: 'Abdul', description: 'First name of the user' })
  @IsString()
  @IsNotEmpty({ message: 'first_name should not be empty' })
  @MaxLength(50, {
    message: 'first_name must be shorter than or equal to 50 characters',
  })
  first_name: string;

  @ApiProperty({ example: 'Karim', description: 'Last name of the user' })
  @IsString()
  @IsNotEmpty({ message: 'last_name should not be empty' })
  @MaxLength(50, {
    message: 'last_name must be shorter than or equal to 50 characters',
  })
  last_name: string;

  @ApiProperty({ example: 'user@example.com' })
  @IsEmail({}, { message: 'email must be an email' })
  @IsNotEmpty({ message: 'email should not be empty' })
  email: string;

  @ApiProperty({ example: 'secret123', minLength: 6 })
  @IsString()
  @IsNotEmpty({ message: 'password should not be empty' })
  @MinLength(6, {
    message: 'password must be longer than or equal to 6 characters',
  })
  password: string;
}
