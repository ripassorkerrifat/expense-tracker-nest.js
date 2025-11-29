import { Injectable, NotFoundException } from '@nestjs/common';
import { Model, Types } from 'mongoose';
import { Role } from '../auth/dto/auth.dto';
import { User } from './user.schema';
import { InjectModel } from '@nestjs/mongoose';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class UserService {
  constructor(@InjectModel(User.name) private userModel: Model<User>) {}

  async createUser(payload: {
    first_name: string;
    last_name: string;
    email: string;
    password: string;
    role: Role;
  }) {
    return await this.userModel.create({
      ...payload,
      email: payload.email.toLowerCase().trim(),
    });
  }

  async findByEmail(email: string) {
    return this.userModel.findOne({ email: email.toLowerCase().trim() }).lean();
  }

  async findById(id: string | Types.ObjectId) {
    const _id = typeof id === 'string' ? new Types.ObjectId(id) : id;
    return this.userModel.findById(_id).lean();
  }

  async updateProfile(
    userId: string | Types.ObjectId,
    update: UpdateProfileDto,
  ) {
    const _id =
      typeof userId === 'string' ? new Types.ObjectId(userId) : userId;

    // Explicitly allow only first_name and last_name
    // ValidationPipe with forbidNonWhitelisted will automatically reject
    // any fields not in UpdateProfileDto (like role, email, password)
    const allowedFields: Partial<Record<keyof UpdateProfileDto, unknown>> = {};
    if (update.first_name !== undefined) {
      allowedFields.first_name = update.first_name;
    }
    if (update.last_name !== undefined) {
      allowedFields.last_name = update.last_name;
    }

    const user = await this.userModel
      .findByIdAndUpdate(_id, allowedFields, { new: true })
      .lean();
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async changePassword(
    userId: string | Types.ObjectId,
    hashedPassword: string,
  ) {
    const _id =
      typeof userId === 'string' ? new Types.ObjectId(userId) : userId;
    const user = await this.userModel
      .findByIdAndUpdate(_id, { password: hashedPassword }, { new: true })
      .lean();
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async createAdmin(payload: {
    first_name: string;
    last_name: string;
    email: string;
    password: string;
    role?: Role;
  }) {
    return this.createUser({
      ...payload,
      role: payload.role ?? 'admin',
    });
  }
}
