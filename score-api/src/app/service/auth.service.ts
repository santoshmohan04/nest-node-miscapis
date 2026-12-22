import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';
import { Model, isValidObjectId } from 'mongoose';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { createHash, randomUUID } from 'crypto';
import { RefreshToken, RefreshTokenDocument } from '../schema/refresh-token.schema';
import { User, UserDocument } from '../schema/user.schema';
import { TokenBlacklist, TokenBlacklistDocument } from '../schema/token-blacklist.schema';
import {
  PasswordResetToken,
  PasswordResetTokenDocument,
} from '../schema/password-reset-token.schema';
import {
  RegisterDto,
  LoginDto,
  AuthResponseDto,
  UpdateProfileDto,
  ChangeProfilePasswordDto,
} from '../dto/auth.dto';
import { PaginationQueryDto } from '../dto/pagination-query.dto';

const PASSWORD_RESET_TOKEN_EXPIRY_MS = 60 * 60 * 1000; // 1 hour

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(TokenBlacklist.name)
    private tokenBlacklistModel: Model<TokenBlacklistDocument>,
    @InjectModel(PasswordResetToken.name)
    private passwordResetTokenModel: Model<PasswordResetTokenDocument>,
    @InjectModel(RefreshToken.name) private refreshTokenModel: Model<RefreshTokenDocument>,
    private jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(registerDto: RegisterDto): Promise<AuthResponseDto> {
    const { email, password, firstName, lastName } = registerDto;

    // Check if user already exists
    const existingUser = await this.userModel.findOne({ email });
    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    // Hash password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Create user
    const user = new this.userModel({
      email,
      password: hashedPassword,
      firstName,
      lastName,
    });

    try {
      await user.save();
    } catch (err) {
      // Guard against a race between the existence check above and the insert
      // (e.g. duplicate-submit from the client) hitting the unique email index.
      if (err?.code === 11000) {
        throw new ConflictException('User with this email already exists');
      }
      throw err;
    }

    return this.issueTokens(user);
  }

  async login(loginDto: LoginDto): Promise<AuthResponseDto> {
    const { email, password } = loginDto;

    // Find user
    const user = await this.userModel.findOne({ email });
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return this.issueTokens(user);
  }

  private async issueTokens(user: UserDocument, sessionId: string = randomUUID()): Promise<AuthResponseDto> {
    const userId = user._id.toString();
    const access_token = this.jwtService.sign({ sub: userId, email: user.email, sessionId, jti: randomUUID() });
    const refreshToken = this.jwtService.sign({ sub: userId, type: 'refresh', sessionId, jti: randomUUID() }, { expiresIn: 7 * 24 * 60 * 60 });
    const payload = this.jwtService.decode(refreshToken) as { exp: number };
    await this.refreshTokenModel.create({ tokenHash: this.hashToken(refreshToken), userId, sessionId, expiresAt: new Date(payload.exp * 1000) });
    return { access_token, refreshToken, refresh_token: refreshToken, user: { id: userId, email: user.email, firstName: user.firstName, lastName: user.lastName } };
  }

  async refreshToken(token: string): Promise<AuthResponseDto> {
    if (!token) throw new UnauthorizedException('Invalid refresh token');
    let payload: { sub: string; type: string; sessionId: string; jti: string };
    try {
      payload = this.jwtService.verify(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
    if (payload.type !== 'refresh' || !payload.sub || !payload.sessionId || !payload.jti || !isValidObjectId(payload.sub)) throw new UnauthorizedException('Invalid refresh token');
    const stored = await this.refreshTokenModel.findOneAndDelete({ tokenHash: this.hashToken(token), userId: payload.sub, sessionId: payload.sessionId, expiresAt: { $gt: new Date() } }).exec();
    if (!stored) throw new UnauthorizedException('Invalid or expired refresh token');
    const user = await this.userModel.findById(payload.sub).exec();
    if (!user || user.isActive === false) throw new UnauthorizedException('Invalid refresh token');
    return this.issueTokens(user, payload.sessionId);
  }

  async logoutSession(sessionId?: string): Promise<void> {
    if (sessionId) await this.refreshTokenModel.deleteMany({ sessionId }).exec();
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  async listUsers(pagination?: PaginationQueryDto) {
    const page = pagination?.page ?? 1;
    const limit = pagination?.limit ?? 20;
    const [users, totalItems] = await Promise.all([
      this.userModel.find().select('-password -fcmToken').skip((page - 1) * limit).limit(limit).exec(),
      this.userModel.countDocuments().exec(),
    ]);
    return { data: users.map((user) => this.publicUser(user)), page, totalPages: Math.ceil(totalItems / limit), totalItems };
  }

  async getUsers() {
    const users = await this.userModel.find().select('-password -fcmToken').exec();
    return users.map((user) => this.publicUser(user));
  }

  async getUser(id: string) {
    if (!isValidObjectId(id)) throw new NotFoundException('User not found');
    const user = await this.userModel.findById(id).select('-password -fcmToken').exec();
    if (!user) throw new NotFoundException('User not found');
    return this.publicUser(user);
  }

  async deleteUser(userId: string, id: string) {
    if (userId !== id) throw new ForbiddenException('You can only delete your own account');
    if (!isValidObjectId(id)) throw new NotFoundException('User not found');
    const result = await this.userModel.deleteOne({ _id: id }).exec();
    if (!result.deletedCount) throw new NotFoundException('User not found');
    await this.refreshTokenModel.deleteMany({ userId: id }).exec();
  }

  private publicUser(user: UserDocument) {
    return { id: user._id.toString(), email: user.email, firstName: user.firstName, lastName: user.lastName, isActive: user.isActive };
  }

  async updateFcmToken(userId: string, fcmToken: string): Promise<void> {
    await this.userModel.findByIdAndUpdate(userId, { fcmToken });
  }

  async getCurrentUser(userId: string) {
    const user = await this.userModel.findById(userId).select('-password');
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return {
      user: {
        userId: user._id.toString(),
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
      },
    };
  }

  async getProfile(userId: string) {
    const user = await this.userModel.findById(userId).select('-password').exec();
    if (!user) {
      throw new NotFoundException('User not found');
    }

    return {
      id: user._id.toString(),
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      createdAt: (user as any).createdAt,
    };
  }

  async updateProfile(userId: string, updateProfileDto: UpdateProfileDto) {
    const user = await this.userModel
      .findByIdAndUpdate(userId, { $set: updateProfileDto }, { new: true })
      .select('-password')
      .exec();

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return {
      id: user._id.toString(),
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      createdAt: (user as any).createdAt,
    };
  }

  async changeProfilePassword(
    userId: string,
    changePasswordDto: ChangeProfilePasswordDto,
  ): Promise<void> {
    const user = await this.userModel.findById(userId).exec();
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const isCurrentPasswordValid = await bcrypt.compare(
      changePasswordDto.currentPassword,
      user.password,
    );
    if (!isCurrentPasswordValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(changePasswordDto.newPassword, saltRounds);
    await this.userModel.findByIdAndUpdate(userId, { password: hashedPassword }).exec();
    await this.refreshTokenModel.deleteMany({ userId }).exec();
  }

  async blacklistToken(token: string): Promise<void> {
    // Decode token to get expiration time
    const decoded = this.jwtService.decode(token) as any;
    if (!decoded || !decoded.exp) {
      throw new UnauthorizedException('Invalid token');
    }

    const expiresAt = new Date(decoded.exp * 1000);

    // Add token to blacklist
    await this.tokenBlacklistModel.create({
      token,
      expiresAt,
    });
  }

  async isTokenBlacklisted(token: string): Promise<boolean> {
    const blacklistedToken = await this.tokenBlacklistModel.findOne({ token });
    return !!blacklistedToken;
  }

  async changePassword(userId: string, newPassword: string): Promise<void> {
    // Hash new password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

    // Update user's password
    await this.userModel.findByIdAndUpdate(userId, { password: hashedPassword });
    await this.refreshTokenModel.deleteMany({ userId }).exec();
  }

  async forgotPassword(email: string): Promise<{ message: string; resetToken?: string }> {
    const user = await this.userModel.findOne({ email }).exec();
    if (!user) {
      // Return success even if user not found (security: don't reveal existence)
      return { message: 'If the email exists, a reset token has been generated' };
    }

    // Invalidate previous unused tokens for this user
    await this.passwordResetTokenModel.updateMany(
      { userId: user._id, used: false },
      { used: true },
    );

    const token = randomUUID();
    const expiresAt = new Date(Date.now() + PASSWORD_RESET_TOKEN_EXPIRY_MS); // 1 hour

    await this.passwordResetTokenModel.create({
      userId: user._id,
      token,
      expiresAt,
      used: false,
    });

    const isProduction = this.configService.get<string>('NODE_ENV') === 'production';
    if (isProduction) {
      return { message: 'Password reset token generated successfully' };
    }

    // In non-production environments this is returned for local/dev integration use.
    return { message: 'Password reset token generated successfully', resetToken: token };
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    const resetToken = await this.passwordResetTokenModel
      .findOne({ token, used: false })
      .exec();

    if (!resetToken) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    if (resetToken.expiresAt < new Date()) {
      throw new BadRequestException('Reset token has expired');
    }

    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

    await this.userModel.findByIdAndUpdate(resetToken.userId, { password: hashedPassword });
    await this.passwordResetTokenModel.findByIdAndUpdate(resetToken._id, { used: true });
    await this.refreshTokenModel.deleteMany({ userId: resetToken.userId.toString() }).exec();
  }
}
