import {
  Injectable,
  InternalServerErrorException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import * as nodemailer from 'nodemailer';

export interface SendMailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
  fromName?: string;
  headers?: Record<string, string>;
}

interface SmtpAttempt {
  host: string;
  port: number;
  secure: boolean;
  requireTLS?: boolean;
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  private getConfig() {
    const host = (process.env.SMTP_HOST || 'smtp.gmail.com').trim();
    const port = Number(process.env.SMTP_PORT) || 587;
    const user = (
      process.env.SMTP_USER ||
      process.env.EMAIL_USER ||
      'senseinindia2024@gmail.com'
    ).trim();
    const rawPass = (process.env.SMTP_PASS || process.env.EMAIL_PASS || '').trim();
    const isGmail =
      host.toLowerCase().includes('gmail') ||
      user.toLowerCase().endsWith('@gmail.com') ||
      user.toLowerCase().endsWith('@googlemail.com');
    // Gmail App Passwords are often copied with spaces; normalize cleanly
    const pass = isGmail ? rawPass.replace(/\s+/g, '') : rawPass;
    const fromEmail = (process.env.SMTP_FROM || user).trim();

    return {
      host,
      port,
      user,
      pass,
      fromEmail,
      isGmail,
      configured: Boolean(host && user && pass),
    };
  }

  isConfigured(): boolean {
    return this.getConfig().configured;
  }

  private buildAttempts(cfg: ReturnType<MailService['getConfig']>): SmtpAttempt[] {
    const attempts: SmtpAttempt[] = [];
    const primarySecure = cfg.port === 465;

    attempts.push({
      host: cfg.host,
      port: cfg.port,
      secure: primarySecure,
      requireTLS: !primarySecure,
    });

    if (cfg.isGmail || cfg.port === 587 || cfg.port === 465) {
      if (cfg.port !== 465) {
        attempts.push({
          host: cfg.host,
          port: 465,
          secure: true,
        });
      }
      if (cfg.port !== 587) {
        attempts.push({
          host: cfg.host,
          port: 587,
          secure: false,
          requireTLS: true,
        });
      }
    }

    return attempts;
  }

  private createTransport(cfg: ReturnType<MailService['getConfig']>, attempt: SmtpAttempt) {
    const options: Record<string, any> = {
      host: attempt.host,
      port: attempt.port,
      secure: attempt.secure,
      ...(attempt.requireTLS ? { requireTLS: true } : {}),
      auth: {
        user: cfg.user,
        pass: cfg.pass,
      },
      // Disable persistent socket pooling for serverless reliability
      pool: false,
      // Prefer IPv4 to avoid IPv6 blackholes/timeouts to smtp.gmail.com
      family: 4,
      connectionTimeout: 7000,
      greetingTimeout: 7000,
      socketTimeout: 10000,
      tls: {
        minVersion: 'TLSv1.2',
        servername: attempt.host,
      },
    };

    return nodemailer.createTransport(options as any);
  }

  private isPermanentAuthError(err: any): boolean {
    const code = String(err?.code || '').toUpperCase();
    const responseCode = Number(err?.responseCode || 0);
    const msg = String(err?.message || '').toLowerCase();
    return (
      code === 'EAUTH' ||
      responseCode === 535 ||
      responseCode === 534 ||
      msg.includes('invalid login') ||
      msg.includes('username and password not accepted') ||
      msg.includes('application-specific password required')
    );
  }

  async sendMail(
    options: SendMailOptions,
  ): Promise<{ messageId: string; accepted: string[]; transport: string }> {
    const cfg = this.getConfig();
    if (!cfg.configured) {
      this.logger.error('SMTP credentials missing: SMTP_USER and SMTP_PASS must be configured.');
      throw new InternalServerErrorException(
        'Email delivery is not configured on the server. Missing SMTP credentials.',
      );
    }

    const recipient = (options.to || '').trim();
    if (!recipient) {
      throw new InternalServerErrorException('Recipient email address is required.');
    }

    const fromLabel = (options.fromName || 'SENSEIN PROFESSIONAL').trim();
    const attempts = this.buildAttempts(cfg);
    let lastError: any = null;

    for (let i = 0; i < attempts.length; i++) {
      const attempt = attempts[i];
      const transporter = this.createTransport(cfg, attempt);
      try {
        const info: any = await transporter.sendMail({
          from: `"${fromLabel}" <${cfg.fromEmail}>`,
          replyTo: cfg.fromEmail,
          to: recipient,
          subject: options.subject,
          ...(options.text ? { text: options.text } : {}),
          html: options.html,
          ...(options.headers ? { headers: options.headers } : {}),
        });

        const accepted = Array.isArray(info?.accepted)
          ? info.accepted.map((a: any) => String(a))
          : [];
        if (accepted.length === 0) {
          throw new Error(
            `SMTP server did not accept recipient (${recipient}): rejected=${JSON.stringify(info?.rejected || [])}`,
          );
        }

        const transportLabel = `${attempt.host}:${attempt.port} (${attempt.secure ? 'SSL' : 'STARTTLS'})`;
        this.logger.log(
          `Email dispatched to ${recipient} via ${transportLabel} [messageId=${info?.messageId || 'n/a'}]`,
        );

        return {
          messageId: String(info?.messageId || ''),
          accepted,
          transport: transportLabel,
        };
      } catch (err: any) {
        lastError = err;
        const transportLabel = `${attempt.host}:${attempt.port} (${attempt.secure ? 'SSL' : 'STARTTLS'})`;
        this.logger.warn(
          `SMTP attempt ${i + 1}/${attempts.length} failed for ${recipient} via ${transportLabel}: ${err?.code || err?.responseCode || ''} ${err?.message || err}`,
        );

        if (this.isPermanentAuthError(err)) {
          throw new ServiceUnavailableException(
            'Email SMTP authentication failed. Please verify the Gmail App Password and SMTP user.',
          );
        }
      } finally {
        try {
          transporter.close();
        } catch {
          // Ignore close cleanup error
        }
      }
    }

    throw new ServiceUnavailableException(
      `Failed to deliver verification email to ${recipient}: ${lastError?.message || 'SMTP connection failed'}`,
    );
  }

  async verifyTransports(): Promise<{
    configured: boolean;
    host: string;
    user: string;
    results: Array<{ port: number; secure: boolean; ok: boolean; error?: string }>;
  }> {
    const cfg = this.getConfig();
    if (!cfg.configured) {
      return {
        configured: false,
        host: cfg.host,
        user: cfg.user,
        results: [],
      };
    }

    const attempts = this.buildAttempts(cfg);
    const results: Array<{ port: number; secure: boolean; ok: boolean; error?: string }> = [];

    for (const attempt of attempts) {
      const transporter = this.createTransport(cfg, attempt);
      try {
        await transporter.verify();
        results.push({ port: attempt.port, secure: attempt.secure, ok: true });
      } catch (err: any) {
        results.push({
          port: attempt.port,
          secure: attempt.secure,
          ok: false,
          error: err?.message || 'Verification failed',
        });
      } finally {
        try {
          transporter.close();
        } catch {
          // Ignore cleanup error
        }
      }
    }

    return {
      configured: true,
      host: cfg.host,
      user: cfg.user,
      results,
    };
  }
}
