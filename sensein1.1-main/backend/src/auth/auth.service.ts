import {
  Injectable,
  UnauthorizedException,
  HttpException,
  HttpStatus,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from './user.schema';
import { RedisService } from '../redis/redis.service';
import { MailService } from '../mail/mail.service';
import * as crypto from 'crypto';
import { getJwtSecret, signJwt } from './jwt.util';

const MAX_OTP_ATTEMPTS = 5;
const OTP_RESEND_COOLDOWN_MS = 30_000;

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly logger = new Logger(AuthService.name);
  private usersStore = new Map<string, any>();
  private localOtpStore = new Map<
    string,
    { otpHash: string; expiresAt: number; attempts: number; lastSentAt: number }
  >();

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    private readonly redisService: RedisService,
    private readonly mailService: MailService,
  ) {}

  async onModuleInit() {
    try {
      const otpCol = this.userModel.db.collection('otp_codes');
      await otpCol.createIndex({ email: 1 }, { unique: true });
      await otpCol.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    } catch (err: any) {
      this.logger.warn(`Could not ensure otp_codes TTL index: ${err?.message}`);
    }
  }

  private hashOtp(email: string, otp: string): string {
    return crypto
      .createHmac('sha256', getJwtSecret())
      .update(`${email.toLowerCase().trim()}:${otp.trim()}`)
      .digest('hex');
  }

  private timingSafeHexEqual(a: string, b: string): boolean {
    if (!a || !b || a.length !== b.length) return false;
    try {
      return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
    } catch {
      return false;
    }
  }

  private timingSafeStringEqual(a: string, b: string): boolean {
    const hashA = crypto.createHash('sha256').update(a).digest();
    const hashB = crypto.createHash('sha256').update(b).digest();
    return crypto.timingSafeEqual(hashA, hashB);
  }

  async checkSmtpHealth() {
    const status = await this.mailService.verifyTransports();
    if (status && typeof status === 'object' && 'user' in status && (status as any).user) {
      const rawUser = String((status as any).user);
      const [localPart, domain] = rawUser.split('@');
      const masked = domain ? `${(localPart || '').slice(0, 2)}***@${domain}` : '***';
      return { ...status, user: masked };
    }
    return status;
  }

  async sendOtp(email: string): Promise<{ success: boolean; message: string; expiresInSeconds: number }> {
    const normalizedEmail = email.toLowerCase().trim();
    const cooldownKey = `otp:cooldown:${normalizedEmail}`;
    const inCooldownRedis = await this.redisService.get(cooldownKey).catch(() => null);
    const localExisting = this.localOtpStore.get(normalizedEmail);
    if (
      inCooldownRedis ||
      (localExisting && Date.now() - localExisting.lastSentAt < OTP_RESEND_COOLDOWN_MS)
    ) {
      throw new HttpException(
        'Please wait 30 seconds before requesting another verification code.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = this.hashOtp(normalizedEmail, otp);
    const ttl = 300; // 5 minutes standard validity
    const expiresAt = new Date(Date.now() + ttl * 1000);

    const emailHtml = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; max-width: 580px; margin: 0 auto; padding: 40px 20px; background-color: #FAF7F5; color: #1A1A1A;">
        <div style="text-align: center; margin-bottom: 28px;">
          <h1 style="color: #5A3859; font-size: 26px; letter-spacing: 0.25em; margin: 0; font-weight: 800;">SENSEIN</h1>
          <p style="letter-spacing: 0.35em; font-size: 10px; color: #8C7A87; margin-top: 6px; text-transform: uppercase;">PROFESSIONAL • PARIS</p>
        </div>

        <div style="background-color: #FFFFFF; border: 1px solid #EFEAE6; border-radius: 16px; padding: 36px 28px; text-align: center; box-shadow: 0 4px 20px rgba(90, 56, 89, 0.05);">
          <div style="display: inline-block; padding: 6px 14px; background-color: #F8F3F7; border-radius: 20px; color: #5A3859; font-size: 11px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 16px;">
            ✦ Secure Account Verification
          </div>

          <h2 style="font-size: 22px; font-weight: 700; color: #1A1A1A; margin: 0 0 12px 0;">Your Verification Code</h2>
          <p style="color: #666666; font-size: 14px; line-height: 1.6; margin: 0 0 28px 0;">
            Use the following 6-digit access code to securely sign in to your SENSEIN account:
          </p>

          <div style="background: linear-gradient(135deg, #5A3859 0%, #3D223C 100%); color: #FFFFFF; font-size: 36px; font-weight: 800; letter-spacing: 12px; padding: 18px 24px; border-radius: 12px; display: inline-block; font-family: monospace; box-shadow: 0 8px 24px rgba(90, 56, 89, 0.25);">
            ${otp}
          </div>

          <p style="color: #999999; font-size: 12px; margin-top: 24px; line-height: 1.5;">
            ⏱ This code is valid for <strong>5 minutes</strong>. If you did not request this verification code, please ignore this email.
          </p>
        </div>

        <div style="text-align: center; margin-top: 32px; color: #A0969E; font-size: 11px; line-height: 1.6;">
          © ${new Date().getFullYear()} SENSEIN PROFESSIONAL. All rights reserved.<br />
          Pure Botanicals • Clinical Grade Formulations
        </div>
      </div>
    `;

    const emailText = `Your SENSEIN verification code is: ${otp}\n\nThis code will expire in 5 minutes.\n\n© ${new Date().getFullYear()} SENSEIN PROFESSIONAL`;

    // Deliver via resilient MailService (fails loudly if unconfigured or unreachable — never fakes success)
    await this.mailService.sendMail({
      to: normalizedEmail,
      subject: `${otp} is your SENSEIN Verification Code`,
      text: emailText,
      html: emailHtml,
      headers: {
        'X-Auto-Response-Suppress': 'All',
      },
    });

    // Persist hashed OTP across MongoDB Atlas (serverless multi-instance consistent), Redis, and bounded memory
    try {
      const otpCol = this.userModel.db.collection('otp_codes');
      await otpCol.updateOne(
        { email: normalizedEmail },
        {
          $set: {
            email: normalizedEmail,
            otpHash,
            attempts: 0,
            expiresAt,
            lastSentAt: new Date(),
            createdAt: new Date(),
          },
          $unset: { otp: '' },
        },
        { upsert: true },
      );
    } catch (err: any) {
      this.logger.warn(`Could not persist OTP to MongoDB otp_codes: ${err.message}`);
    }

    await this.redisService.set(`otp:hash:${normalizedEmail}`, otpHash, ttl);
    await this.redisService.set(`otp:attempts:${normalizedEmail}`, '0', ttl);
    await this.redisService.set(cooldownKey, '1', Math.ceil(OTP_RESEND_COOLDOWN_MS / 1000));

    if (this.localOtpStore.size > 2000) {
      this.localOtpStore.clear();
    }
    this.localOtpStore.set(normalizedEmail, {
      otpHash,
      expiresAt: expiresAt.getTime(),
      attempts: 0,
      lastSentAt: Date.now(),
    });

    this.logger.log(`Live 6-digit OTP email dispatched to: ${normalizedEmail}`);

    return {
      success: true,
      message: `A 6-digit verification code has been dispatched to ${normalizedEmail}.`,
      expiresInSeconds: ttl,
    };
  }

  async verifyOtp(email: string, otp: string): Promise<{ success: boolean; token: string; user: any }> {
    const normalizedEmail = email.toLowerCase().trim();
    const cleanOtp = (otp || '').trim();
    const otpCol = this.userModel.db.collection('otp_codes');

    let storedHash = await this.redisService.get(`otp:hash:${normalizedEmail}`);
    let attemptCount = Number((await this.redisService.get(`otp:attempts:${normalizedEmail}`)) || '0') || 0;

    if (!storedHash) {
      try {
        const otpDoc = await otpCol.findOne({ email: normalizedEmail });
        if (otpDoc && otpDoc.expiresAt) {
          if (Date.now() <= new Date(otpDoc.expiresAt).getTime()) {
            storedHash = otpDoc.otpHash
              ? String(otpDoc.otpHash)
              : otpDoc.otp
              ? this.hashOtp(normalizedEmail, String(otpDoc.otp))
              : null;
            attemptCount = Number(otpDoc.attempts || 0);
          } else {
            await otpCol.deleteOne({ email: normalizedEmail }).catch(() => undefined);
          }
        }
      } catch (err: any) {
        this.logger.warn(`Failed checking MongoDB otp_codes: ${err.message}`);
      }
    }

    if (!storedHash && this.localOtpStore.has(normalizedEmail)) {
      const item = this.localOtpStore.get(normalizedEmail)!;
      if (Date.now() <= item.expiresAt) {
        storedHash = item.otpHash;
        attemptCount = Math.max(attemptCount, item.attempts);
      } else {
        this.localOtpStore.delete(normalizedEmail);
      }
    }

    if (!storedHash) {
      throw new UnauthorizedException('Verification code has expired or was not requested. Please request a new code.');
    }

    if (attemptCount >= MAX_OTP_ATTEMPTS) {
      await this.redisService.del(`otp:hash:${normalizedEmail}`);
      await this.redisService.del(`otp:attempts:${normalizedEmail}`);
      this.localOtpStore.delete(normalizedEmail);
      await otpCol.deleteOne({ email: normalizedEmail }).catch(() => undefined);
      throw new UnauthorizedException('Too many incorrect verification attempts. Please request a new code.');
    }

    const candidateHash = this.hashOtp(normalizedEmail, cleanOtp);
    if (!this.timingSafeHexEqual(storedHash, candidateHash)) {
      const nextAttempts = attemptCount + 1;
      await this.redisService.set(`otp:attempts:${normalizedEmail}`, String(nextAttempts), 300);
      const localItem = this.localOtpStore.get(normalizedEmail);
      if (localItem) localItem.attempts = nextAttempts;
      await otpCol.updateOne({ email: normalizedEmail }, { $inc: { attempts: 1 } }).catch(() => undefined);

      if (nextAttempts >= MAX_OTP_ATTEMPTS) {
        await this.redisService.del(`otp:hash:${normalizedEmail}`);
        this.localOtpStore.delete(normalizedEmail);
        await otpCol.deleteOne({ email: normalizedEmail }).catch(() => undefined);
        throw new UnauthorizedException('Too many incorrect verification attempts. Please request a new code.');
      }

      throw new UnauthorizedException('Invalid 6-digit verification code. Please check your email and try again.');
    }

    // Clean up consumed OTP across all stores
    await this.redisService.del(`otp:hash:${normalizedEmail}`);
    await this.redisService.del(`otp:attempts:${normalizedEmail}`);
    this.localOtpStore.delete(normalizedEmail);
    try {
      await otpCol.deleteOne({ email: normalizedEmail });
    } catch {
      // Ignore cleanup error
    }

    // Fetch or create user in MongoDB Atlas
    let user: any = null;
    try {
      user = await this.userModel.findOne({ email: normalizedEmail });
      if (!user) {
        const rawName = normalizedEmail.split('@')[0].replace(/[^a-zA-Z]/g, ' ').trim();
        const name = (rawName.charAt(0).toUpperCase() + rawName.slice(1)) || 'Patron';
        user = await this.userModel.create({
          email: normalizedEmail,
          name,
          role: 'customer',
          avatarUrl: 'https://res.cloudinary.com/dqddawu42/image/upload/v1/sensein/users/default_avatar.png',
        });
        this.logger.log(`New user registered in MongoDB Atlas: ${user.email} (ID: ${user._id})`);
      }
    } catch (err: any) {
      this.logger.warn(`MongoDB operation failed in verifyOtp, falling back to local store: ${err.message}`);
      user = this.usersStore.get(normalizedEmail);
      if (!user) {
        const rawName = normalizedEmail.split('@')[0].replace(/[^a-zA-Z]/g, ' ').trim();
        const name = (rawName.charAt(0).toUpperCase() + rawName.slice(1)) || 'Patron';
        user = {
          id: 'usr_' + crypto.randomUUID().slice(0, 12),
          email: normalizedEmail,
          name,
          role: 'customer',
        };
        if (this.usersStore.size > 2000) {
          this.usersStore.clear();
        }
        this.usersStore.set(normalizedEmail, user);
      }
    }

    const userId = user._id ? user._id.toString() : user.id;
    const payload = { sub: userId, email: user.email, role: user.role };
    const token = signJwt(payload, '7d');

    return {
      success: true,
      token,
      user: {
        id: userId,
        email: user.email,
        name: user.name,
        role: user.role,
        avatarUrl: user.avatarUrl,
        phone: user.phone,
      },
    };
  }

  async adminLogin(email: string, pass: string): Promise<{ success: boolean; token: string; access_token?: string; user: any }> {
    const cleanIdentifier = (email || '').trim().toLowerCase();
    const cleanPass = (pass || '').trim();

    const configuredAdminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const configuredAdminPass = (process.env.ADMIN_PASSWORD || '').trim();
    const configuredAdminName =
      (process.env.ADMIN_NAME || 'Executive Concierge & Director').trim();

    if (!configuredAdminEmail || !configuredAdminPass) {
      this.logger.error(
        'Admin login attempted while ADMIN_EMAIL or ADMIN_PASSWORD environment variable is unset.',
      );
      throw new UnauthorizedException(
        'Executive login is not configured on the server. Set ADMIN_EMAIL and ADMIN_PASSWORD.',
      );
    }

    const emailMatches =
      this.timingSafeStringEqual(cleanIdentifier, configuredAdminEmail) ||
      (cleanIdentifier === 'admin' && configuredAdminEmail.startsWith('admin@'));
    const passMatches = this.timingSafeStringEqual(cleanPass, configuredAdminPass);

    if (!cleanIdentifier || !cleanPass || !emailMatches || !passMatches) {
      this.logger.warn(`Failed executive login attempt for: ${cleanIdentifier || 'empty'}`);
      throw new UnauthorizedException('Access Denied: Invalid admin username or password.');
    }

    const adminId = 'adm_' + crypto.randomUUID().slice(0, 12);
    const payload = {
      sub: adminId,
      email: configuredAdminEmail,
      name: configuredAdminName,
      role: 'Super Administrator',
    };

    const token = signJwt(payload, '8h');

    this.logger.log(`Executive login successful: ${configuredAdminEmail} (Super Administrator)`);

    return {
      success: true,
      token,
      access_token: token,
      user: {
        id: adminId,
        name: configuredAdminName,
        email: configuredAdminEmail,
        role: 'Super Administrator',
        lastLogin: new Date().toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          day: 'numeric',
          month: 'short',
        }),
      },
    };
  }

  async getProfile(userId: string): Promise<any> {
    try {
      const user = await this.userModel.findById(userId).lean();
      if (user) return { ...user, id: (user as any)._id?.toString() };
    } catch (e) {
      for (const user of this.usersStore.values()) {
        if (user.id === userId || user.email === userId) return user;
      }
    }
    return null;
  }

  async updateAvatar(userId: string, avatarUrl: string): Promise<any> {
    try {
      const updated = await this.userModel.findByIdAndUpdate(
        userId,
        { avatarUrl },
        { new: true }
      ).lean();
      return updated;
    } catch (err) {
      this.logger.error(`Failed to update avatar in MongoDB: ${err.message}`);
      return null;
    }
  }
}
