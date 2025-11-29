import { Body, Controller, Get, Patch, Post, UseGuards } from '@nestjs/common';
import { UserService } from './user.service';
import { RegisterDto, Role } from '../auth/dto/auth.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UpdateProfileDto } from './dto/update-profile.dto';

interface CurrentUserPayload {
  userId: string;
  email: string;
  role: Role;
}

@ApiTags('Users')
@ApiCookieAuth('access_token')
@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Post('admin')
  @Roles('super_admin')
  @ApiOperation({
    summary: 'Create an admin or super_admin user (super_admin only)',
    description:
      'Only super_admin can create other users. Can create both admin and super_admin roles.',
  })
  async createAdmin(@Body() dto: RegisterDto) {
    const admin = await this.userService.createAdmin({
      first_name: dto.first_name,
      last_name: dto.last_name,
      email: dto.email,
      password: dto.password,
      role: dto.role,
    });
    return {
      message: 'Admin user created successfully',
      data: admin,
    };
  }

  @Get('me')
  @ApiOperation({ summary: 'Get profile of current logged in user' })
  async getMe(@CurrentUser() user: CurrentUserPayload) {
    const profile = await this.userService.findById(user.userId);
    return {
      message: 'User profile fetched successfully',
      data: profile,
    };
  }

  @Patch('me')
  @ApiOperation({
    summary: 'Update first_name / last_name of current user',
    description:
      'Only first_name and last_name can be updated. Role, email, and password cannot be changed through this endpoint.',
  })
  async updateMe(
    @CurrentUser() user: CurrentUserPayload,
    @Body() body: UpdateProfileDto,
  ) {
    const updated = await this.userService.updateProfile(user.userId, body);
    return {
      message: 'User profile updated successfully',
      data: updated,
    };
  }
}
