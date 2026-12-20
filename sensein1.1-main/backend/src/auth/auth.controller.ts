import {
  Controller,
  Post,
  Body,
  Get,
  Headers,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { AdminLoginDto, SendOtpDto, VerifyOtpDto } from './auth.dto';
import { AdminGuard } from './admin.guard';
import { verifyJwt } from './jwt.util';
import { RateLimit, RateLimitGuard } from '../common/rate-limit.guard';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('send-otp')
  @UseGuards(RateLimitGuard)
  @RateLimit(5, 600, 'auth_send_otp')
  @ApiOperation({ summary: 'Send 6-digit verification code to email' })
  @ApiResponse({ status: 200, description: 'OTP generated and sent' })
  async sendOtp(@Body() dto: SendOtpDto) {
    return this.authService.sendOtp(dto.email);
  }

  @Post('verify-otp')
  @UseGuards(RateLimitGuard)
  @RateLimit(10, 600, 'auth_verify_otp')
  @ApiOperation({ summary: 'Verify OTP and issue JWT access token' })
  @ApiResponse({ status: 200, description: 'Authentication successful' })
  async verifyOtp(@Body() dto: VerifyOtpDto) {
    return this.authService.verifyOtp(dto.email, dto.otp);
  }

  @Post('admin/login')
  @UseGuards(RateLimitGuard)
  @RateLimit(8, 900, 'auth_admin_login')
  @ApiOperation({ summary: 'Executive Admin Login via Username / Password' })
  @ApiResponse({ status: 200, description: 'Admin authentication successful and JWT issued' })
  async adminLogin(@Body() body: AdminLoginDto) {
    const identifier = body.username || body.email || '';
    const pass = body.password || body.pass || '';
    return this.authService.adminLogin(identifier, pass);
  }

  @Get('smtp-status')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Verify live SMTP transport connectivity (Admin diagnostic)' })
  async getSmtpStatus() {
    return this.authService.checkSmtpHealth();
  }

  @Get('me')
  @ApiOperation({ summary: 'Get authenticated user profile' })
  async getMe(@Headers('authorization') authHeader: string) {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Authorization token required');
    }
    const token = authHeader.slice(7).trim();
    try {
      const decoded: any = verifyJwt(token);
      const user = await this.authService.getProfile(decoded.sub);
      return {
        success: true,
        user: user || {
          id: decoded.sub,
          email: decoded.email,
          name: decoded.name,
          role: decoded.role,
        },
      };
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}
