import { ConflictException, Injectable } from '@nestjs/common';
import { Model } from 'mongoose';
import { RegisterDto } from '../auth/auth.dto';
import { User } from './user.schema';
import { InjectModel } from '@nestjs/mongoose';

@Injectable()
export class UserService {
  constructor(@InjectModel(User.name) private userModel: Model<User>) {}

  async createUser(registerDto: RegisterDto) {
    try {
      return await this.userModel.create(registerDto);
    } catch (error: any) {
      if (
        (error as { code?: number })?.code === 11000 &&
        (error as { keyPattern?: Record<string, unknown> })?.keyPattern
      ) {
        // 11000 is duplicate key error
        const fields = Object.keys(
          (error as { keyPattern?: Record<string, unknown> })?.keyPattern ?? {},
        );
        const message = `The following field(s) already exist: ${fields.join(', ')}`;
        throw new ConflictException(message);
      } else {
        throw new ConflictException('Failed to create user');
      }
    }
  }
}
