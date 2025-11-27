import { Injectable } from '@nestjs/common';
import { UserService } from '../user/user.service';
import { RegisterDto } from './auth.dto';
import bcrypt from 'bcrypt';
import { User } from '../user/user.schema';

const SALT_ROUNDS = 10;

@Injectable()
export class AuthService {
  constructor(private readonly userService: UserService) {}
  async register(registerDto: RegisterDto): Promise<User> {
    const hashedPassword = await bcrypt.hash(registerDto.password, SALT_ROUNDS);
    registerDto.password = hashedPassword;

    return await this.userService.createUser(registerDto);
  }
}
