import {
  Controller,
  Post,
  Body,
  UseGuards,
  Request,
  Patch,
  Get,
  Put,
  Param,
  Query,
  Delete,
  HttpCode,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { AuthService } from '../service/auth.service';
import {
  RegisterDto,
  LoginDto,
  ChangePasswordDto,
  UpdateProfileDto,
  ChangeProfilePasswordDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  AuthResponseDto,
  UserResponseDto,
  RefreshTokenDto,
} from '../dto/auth.dto';
import { PaginationQueryDto } from '../dto/pagination-query.dto';
import { FcmTokenDto } from '../dto/bot.dto';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @ApiOperation({ summary: 'Register a new user' })
  @ApiBody({ type: RegisterDto })
  @ApiResponse({
    status: 201,
    description: 'User registered successfully',
    type: AuthResponseDto,
    example: {
      access_token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
      user: {
        id: '507f1f77bcf86cd799439011',
        email: 'user@example.com',
        firstName: 'John',
        lastName: 'Doe',
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @Post('register')
  async register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  @ApiOperation({ summary: 'Login with email and password' })
  @ApiBody({ type: LoginDto })
  @ApiResponse({
    status: 200,
    description: 'Login successful',
    type: AuthResponseDto,
    example: {
      access_token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
      user: {
        id: '507f1f77bcf86cd799439011',
        email: 'user@example.com',
        firstName: 'John',
        lastName: 'Doe',
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  @Post('login')
  async login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  @Post('refresh-token')
  @HttpCode(200)
  @ApiOperation({ summary: 'Rotate a refresh token and issue a new access token' })
  @ApiBody({ type: RefreshTokenDto })
  @ApiResponse({ status: 200, type: AuthResponseDto })
  @ApiResponse({ status: 401, description: 'Invalid or expired refresh token' })
  refreshToken(@Body() dto: RefreshTokenDto) {
    return this.authService.refreshToken(dto.refreshToken || dto.refresh_token);
  }

  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current logged-in user information' })
  @ApiResponse({
    status: 200,
    description: 'Current user information',
    type: UserResponseDto,
    example: {
      id: '507f1f77bcf86cd799439011',
      email: 'user@example.com',
      firstName: 'John',
      lastName: 'Doe',
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @UseGuards(JwtAuthGuard)
  @Get('me')
  async getCurrentUser(@Request() req: any) {
    return this.authService.getCurrentUser(req.user.userId);
  }

  @ApiBearerAuth()
  @ApiOperation({ summary: 'Logout user' })
  @ApiResponse({
    status: 200,
    description: 'Logged out successfully',
    example: { message: 'Logged out successfully' },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @UseGuards(JwtAuthGuard)
  @Post('logout')
  async logout(@Request() req: any) {
    // Extract token from Authorization header
    const token = req.headers.authorization?.replace('Bearer ', '');

    if (token) {
      await this.authService.blacklistToken(token);
    }
    await this.authService.logoutSession(req.user.sessionId);

    return { message: 'Logged out successfully' };
  }

  @ApiBearerAuth()
  @ApiOperation({ summary: 'Change user password' })
  @ApiBody({ type: ChangePasswordDto })
  @ApiResponse({
    status: 200,
    description: 'Password changed successfully',
    example: { message: 'Password changed successfully' },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @UseGuards(JwtAuthGuard)
  @Post('change-password')
  async changePassword(@Request() req: any, @Body() changePasswordDto: ChangePasswordDto) {
    await this.authService.changePassword(req.user.userId, changePasswordDto.password);
    return { message: 'Password changed successfully' };
  }

  @ApiOperation({ summary: 'Request password reset via email' })
  @ApiBody({ type: ForgotPasswordDto })
  @ApiResponse({
    status: 200,
    description: 'Password reset email sent',
    example: { message: 'Password reset email sent to user@example.com' },
  })
  @ApiResponse({ status: 404, description: 'User not found' })
  @Post('forgot-password')
  async forgotPassword(@Body() forgotPasswordDto: ForgotPasswordDto) {
    return this.authService.forgotPassword(forgotPasswordDto.email);
  }

  @ApiOperation({ summary: 'Reset password using token' })
  @ApiBody({ type: ResetPasswordDto })
  @ApiResponse({
    status: 200,
    description: 'Password reset successfully',
    example: { message: 'Password reset successfully' },
  })
  @ApiResponse({ status: 400, description: 'Invalid or expired token' })
  @Post('reset-password')
  async resetPassword(@Body() resetPasswordDto: ResetPasswordDto) {
    await this.authService.resetPassword(
      resetPasswordDto.token,
      resetPasswordDto.newPassword,
    );
    return { message: 'Password reset successfully' };
  }
}


@ApiTags('Profile')
@Controller('profile')
export class ProfileController {
  constructor(private readonly authService: AuthService) {}

  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get user profile information' })
  @ApiResponse({
    status: 200,
    description: 'User profile information',
    type: UserResponseDto,
    example: {
      id: '507f1f77bcf86cd799439011',
      email: 'user@example.com',
      firstName: 'John',
      lastName: 'Doe',
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @UseGuards(JwtAuthGuard)
  @Get()
  async getProfile(@Request() req) {
    return this.authService.getProfile(req.user.userId);
  }

  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update user profile information' })
  @ApiBody({ type: UpdateProfileDto })
  @ApiResponse({
    status: 200,
    description: 'Profile updated successfully',
    type: UserResponseDto,
    example: {
      id: '507f1f77bcf86cd799439011',
      email: 'user@example.com',
      firstName: 'Jane',
      lastName: 'Smith',
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @UseGuards(JwtAuthGuard)
  @Put()
  async updateProfile(@Request() req, @Body() updateProfileDto: UpdateProfileDto) {
    return this.authService.updateProfile(req.user.userId, updateProfileDto);
  }

  @ApiBearerAuth()
  @ApiOperation({ summary: 'Change profile password' })
  @ApiBody({ type: ChangeProfilePasswordDto })
  @ApiResponse({
    status: 200,
    description: 'Password changed successfully',
    example: { message: 'Password changed successfully' },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized or incorrect current password' })
  @UseGuards(JwtAuthGuard)
  @Put('password')
  async changeProfilePassword(
    @Request() req,
    @Body() changeProfilePasswordDto: ChangeProfilePasswordDto,
  ) {
    await this.authService.changeProfilePassword(req.user.userId, changeProfilePasswordDto);
    return { message: 'Password changed successfully' };
  }
}

@ApiTags('Users')
@Controller('users')
export class UsersController {
  constructor(private readonly authService: AuthService) {}

  @Get()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'List users' })
  list() { return this.authService.getUsers(); }

  @Get('paged')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'List users with pagination' })
  paged(@Query() query: PaginationQueryDto) { return this.authService.listUsers(query); }

  @Get(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get a user by ID' })
  get(@Param('id') id: string) { return this.authService.getUser(id); }

  @Delete(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Delete your own account' })
  async delete(@Request() req, @Param('id') id: string) {
    await this.authService.deleteUser(req.user.userId, id);
    return { message: 'User deleted successfully' };
  }

  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update FCM token for push notifications' })
  @ApiBody({ type: FcmTokenDto })
  @ApiResponse({
    status: 200,
    description: 'FCM token updated successfully',
    example: { message: 'FCM token updated successfully' },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @UseGuards(JwtAuthGuard)
  @Patch('fcm-token')
  async updateFcmToken(@Request() req: any, @Body() fcmTokenDto: FcmTokenDto) {
    await this.authService.updateFcmToken(req.user.userId, fcmTokenDto.fcmToken);
    return { message: 'FCM token updated successfully' };
  }
}