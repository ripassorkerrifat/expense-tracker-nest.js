import {
  IsString,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  MinLength,
  MaxLength,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export const ROLES = ['admin', 'super_admin'] as const;
export type Role = (typeof ROLES)[number];

export class RegisterDto {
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

  @ApiProperty({ example: 'admin@example.com' })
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

  @ApiProperty({ enum: ROLES, example: 'admin' })
  @IsEnum(ROLES, {
    message: 'role must be one of the following values: admin, super_admin',
  })
  role: Role;
}

export class LoginDto {
  @ApiProperty({ example: 'admin@example.com' })
  @IsEmail({}, { message: 'email must be an email' })
  @IsNotEmpty({ message: 'email should not be empty' })
  email: string;

  @ApiProperty({ example: 'secret123' })
  @IsString()
  @IsNotEmpty({ message: 'password should not be empty' })
  password: string;
}

export class ChangePasswordDto {
  @ApiProperty({ example: 'oldPassword123' })
  @IsString()
  @IsNotEmpty({ message: 'current_password should not be empty' })
  current_password: string;

  @ApiProperty({ example: 'newPassword456', minLength: 6 })
  @IsString()
  @IsNotEmpty({ message: 'new_password should not be empty' })
  @MinLength(6, {
    message: 'new_password must be longer than or equal to 6 characters',
  })
  new_password: string;
}
