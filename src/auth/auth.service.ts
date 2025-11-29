import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcrypt';
import { UserService } from '../user/user.service';
import { ChangePasswordDto, LoginDto, Role } from './dto/auth.dto';
import { RegisterUserDto } from './dto/register-user.dto';
import { User } from '../user/user.schema';

const SALT_ROUNDS = 10;

interface JwtPayload {
  sub: string;
  email: string;
  role: Role;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly userService: UserService,
    private readonly jwtService: JwtService,
  ) {}

  async register(registerDto: RegisterUserDto): Promise<User> {
    const hashedPassword = await bcrypt.hash(registerDto.password, SALT_ROUNDS);
    // Always default to 'admin' role - users cannot create super_admin
    return this.userService.createUser({
      ...registerDto,
      password: hashedPassword,
      role: 'admin',
    });
  }

  async login(loginDto: LoginDto) {
    const user = await this.validateUser(loginDto.email, loginDto.password);
    const payload: JwtPayload = {
      sub: String(user._id),
      email: user.email,
      role: user.role as Role,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      accessToken,
      user: {
        id: payload.sub,
        email: payload.email,
        role: payload.role,
        first_name: user.first_name,
        last_name: user.last_name,
      },
    };
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.userService.findById(userId);
    if (!user || !user.password) {
      throw new BadRequestException('User not found');
    }

    const isMatch = await bcrypt.compare(dto.current_password, user.password);
    if (!isMatch) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const hashedPassword = await bcrypt.hash(dto.new_password, SALT_ROUNDS);
    await this.userService.changePassword(userId, hashedPassword);

    return { message: 'Password changed successfully' };
  }

  async validateUser(email: string, plainPassword: string) {
    const user = await this.userService.findByEmail(email);
    if (!user || !user.password) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isMatch = await bcrypt.compare(plainPassword, user.password);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return user;
  }
}
