import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { isAdminRole, verifyJwt } from './jwt.util';

@Injectable()
export class UserGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const authHeader =
      request.headers['authorization'] || request.headers['Authorization'];

    if (!authHeader || typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Authentication required. Please sign in to continue.');
    }

    const token = authHeader.slice(7).trim();
    if (!token || token === 'null' || token === 'undefined') {
      throw new UnauthorizedException('Authentication token missing.');
    }

    try {
      const decoded: any = verifyJwt(token);
      if (!decoded || (!decoded.sub && !decoded.email)) {
        throw new UnauthorizedException('Invalid authentication claims.');
      }
      request.authUser = decoded;
      request.isAdmin = isAdminRole(decoded?.role);
      return true;
    } catch (err: any) {
      if (err instanceof UnauthorizedException) throw err;
      throw new UnauthorizedException('Session expired or invalid. Please sign in again.');
    }
  }
}

export function tryExtractAuthUser(request: any): { user: any | null; isAdmin: boolean } {
  const authHeader =
    request?.headers?.['authorization'] || request?.headers?.['Authorization'];
  if (!authHeader || typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    return { user: null, isAdmin: false };
  }
  const token = authHeader.slice(7).trim();
  if (!token || token === 'null' || token === 'undefined') {
    return { user: null, isAdmin: false };
  }
  try {
    const decoded = verifyJwt(token);
    return { user: decoded, isAdmin: isAdminRole(decoded?.role) };
  } catch {
    return { user: null, isAdmin: false };
  }
}
