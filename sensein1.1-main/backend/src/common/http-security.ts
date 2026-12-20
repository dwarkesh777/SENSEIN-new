import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';

export function escapeRegex(value: string): string {
  return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function normalizeSafeFrontendRedirect(
  requestedUrl: string | undefined,
  defaultPath: string,
): string {
  const configuredFrontend = (
    process.env.FRONTEND_URL ||
    (process.env.NODE_ENV !== 'production' ? 'http://localhost:3000' : 'https://sensein.in')
  )
    .split(',')[0]
    .trim()
    .replace(/\/+$/, '');

  if (!requestedUrl) {
    return `${configuredFrontend}${defaultPath}`;
  }

  try {
    const allowedOrigin = new URL(configuredFrontend).origin;
    const candidate =
      requestedUrl.startsWith('/') && !requestedUrl.startsWith('//')
        ? new URL(`${configuredFrontend}${requestedUrl}`)
        : new URL(requestedUrl);

    if (
      candidate.origin === allowedOrigin &&
      (candidate.protocol === 'https:' ||
        (process.env.NODE_ENV !== 'production' && candidate.protocol === 'http:'))
    ) {
      return candidate.toString();
    }
  } catch {
    // Fall back to safe configured frontend URL
  }

  return `${configuredFrontend}${defaultPath}`;
}

export function buildCorsOriginValidator(): (
  origin: string | undefined,
  callback: (err: Error | null, allow?: boolean) => void,
) => void {
  const envOrigins = [
    ...(process.env.FRONTEND_URL || '').split(','),
    ...(process.env.CORS_ALLOWED_ORIGINS || '').split(','),
  ]
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  const allowedSet = new Set<string>([
    ...envOrigins,
    'https://sensein.in',
    'https://www.sensein.in',
  ]);

  if (process.env.NODE_ENV !== 'production') {
    allowedSet.add('http://localhost:3000');
    allowedSet.add('http://127.0.0.1:3000');
  }

  return (origin, callback) => {
    if (!origin) {
      // Allow server-to-server requests, curl/health checks, and webhooks (no Origin header)
      return callback(null, true);
    }

    const cleanOrigin = origin.trim().replace(/\/+$/, '');
    if (allowedSet.has(cleanOrigin)) {
      return callback(null, true);
    }

    // Permit preview subdomains of explicitly configured Vercel hosts in non-prod or explicit preview mode
    if (
      process.env.ALLOW_VERCEL_PREVIEWS === 'true' &&
      /^https:\/\/[a-z0-9-]+-[a-z0-9-]+\.vercel\.app$/i.test(cleanOrigin)
    ) {
      return callback(null, true);
    }

    return callback(null, false);
  };
}

export function securityHeadersMiddleware(
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  res.setHeader('X-XSS-Protection', '0');
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const isHttp = exception instanceof HttpException;
    const status = isHttp
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;

    const isProd = process.env.NODE_ENV === 'production';

    if (status >= 500) {
      this.logger.error(
        `${request?.method || 'REQ'} ${request?.url || ''} -> ${status}: ${
          exception instanceof Error ? exception.message : String(exception)
        }`,
      );
    }

    if (isHttp) {
      const exceptionRes = exception.getResponse();
      if (isProd && status >= 500) {
        response.status(status).json({
          statusCode: status,
          message: 'An internal server error occurred. Please try again shortly.',
        });
        return;
      }

      if (typeof exceptionRes === 'object' && exceptionRes !== null) {
        response.status(status).json(exceptionRes);
      } else {
        response.status(status).json({
          statusCode: status,
          message: String(exceptionRes),
        });
      }
      return;
    }

    response.status(status).json({
      statusCode: status,
      message: isProd
        ? 'An internal server error occurred. Please try again shortly.'
        : exception instanceof Error
        ? exception.message
        : 'Internal server error',
    });
  }
}
