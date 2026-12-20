import { InternalServerErrorException } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';

const ALLOWED_ADMIN_ROLES = new Set([
  'admin',
  'super_admin',
  'super administrator',
  'executive director',
  'operations manager',
]);

export function getJwtSecret(): string {
  const secret = (process.env.JWT_SECRET || '').trim();
  if (!secret || secret.length < 16) {
    throw new InternalServerErrorException(
      'Server authentication secret (JWT_SECRET) is missing or insecurely configured.',
    );
  }
  return secret;
}

export function isAdminRole(role: unknown): boolean {
  const normalized = String(role || '').trim().toLowerCase();
  return ALLOWED_ADMIN_ROLES.has(normalized);
}

export function signJwt(
  payload: Record<string, any>,
  expiresIn: jwt.SignOptions['expiresIn'] = '7d',
): string {
  return jwt.sign(payload, getJwtSecret(), {
    algorithm: 'HS256',
    expiresIn,
  });
}

export function verifyJwt(token: string): any {
  return jwt.verify(token, getJwtSecret(), {
    algorithms: ['HS256'],
  });
}
