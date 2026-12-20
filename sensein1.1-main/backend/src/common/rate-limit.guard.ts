import {
  Injectable,
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Optional,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RedisService } from '../redis/redis.service';

export interface RateLimitConfig {
  limit: number;
  windowSeconds: number;
  keyPrefix?: string;
}

export const RATE_LIMIT_KEY = 'rateLimit';
export const RateLimit = (limit: number, windowSeconds: number, keyPrefix?: string) =>
  SetMetadata(RATE_LIMIT_KEY, { limit, windowSeconds, keyPrefix } as RateLimitConfig);

@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly fallbackBuckets = new Map<string, { count: number; resetAt: number }>();

  constructor(
    @Optional() private readonly reflector?: Reflector,
    @Optional() private readonly redisService?: RedisService,
  ) {}

  private extractClientIp(request: any): string {
    const xff = request?.headers?.['x-forwarded-for'];
    if (typeof xff === 'string' && xff.trim()) {
      return xff.split(',')[0].trim();
    }
    return String(request?.ip || request?.socket?.remoteAddress || 'unknown');
  }

  private async incrementBucket(key: string, windowSeconds: number): Promise<number> {
    if (this.redisService) {
      const currentRaw = await this.redisService.get(key).catch(() => null);
      const nextCount = (Number(currentRaw) || 0) + 1;
      await this.redisService.set(key, String(nextCount), windowSeconds).catch(() => undefined);
      return nextCount;
    }

    const now = Date.now();
    if (this.fallbackBuckets.size > 5000) {
      for (const [k, v] of this.fallbackBuckets.entries()) {
        if (v.resetAt <= now) this.fallbackBuckets.delete(k);
      }
      if (this.fallbackBuckets.size > 5000) {
        this.fallbackBuckets.clear();
      }
    }

    const existing = this.fallbackBuckets.get(key);
    if (!existing || existing.resetAt <= now) {
      this.fallbackBuckets.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
      return 1;
    }

    existing.count += 1;
    return existing.count;
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const config = this.reflector?.getAllAndOverride<RateLimitConfig>(RATE_LIMIT_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!config) return true;

    const request = context.switchToHttp().getRequest();
    const ip = this.extractClientIp(request);
    const emailPart = String(
      request?.body?.email || request?.body?.username || request?.body?.customerEmail || '',
    )
      .trim()
      .toLowerCase();

    const prefix = config.keyPrefix || context.getHandler().name || 'route';
    const bucketKey = `rl:${prefix}:${ip}:${emailPart || 'anon'}`;

    const count = await this.incrementBucket(bucketKey, config.windowSeconds);
    if (count > config.limit) {
      throw new HttpException(
        `Too many requests. Please wait ${config.windowSeconds} seconds before trying again.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    return true;
  }
}
