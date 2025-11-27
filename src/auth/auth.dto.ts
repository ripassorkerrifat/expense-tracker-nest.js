import {
  IsString,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  MinLength,
  MaxLength,
} from 'class-validator';

export class RegisterDto {
  @IsString()
  @IsNotEmpty({ message: 'first_name should not be empty' })
  @MaxLength(50, {
    message: 'first_name must be shorter than or equal to 50 characters',
  })
  first_name: string;

  @IsString()
  @IsNotEmpty({ message: 'last_name should not be empty' })
  @MaxLength(50, {
    message: 'last_name must be shorter than or equal to 50 characters',
  })
  last_name: string;

  @IsEmail({}, { message: 'email must be an email' })
  @IsNotEmpty({ message: 'email should not be empty' })
  email: string;

  @IsString()
  @IsNotEmpty({ message: 'password should not be empty' })
  @MinLength(6, {
    message: 'password must be longer than or equal to 6 characters',
  })
  password: string;

  @IsEnum(['admin', 'super_admin'], {
    message: 'role must be one of the following values: admin, super_admin',
  })
  role: 'admin' | 'super_admin';
}
