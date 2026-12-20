import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { isAdminRole, verifyJwt } from './jwt.util';

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const authHeader =
      request.headers['authorization'] || request.headers['Authorization'];

    if (!authHeader || typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException(
        'Authentication required. Missing or malformed Bearer authorization token.',
      );
    }

    const token = authHeader.slice(7).trim();
    if (!token || token === 'null' || token === 'undefined') {
      throw new UnauthorizedException(
        'Authentication required. Missing or malformed Bearer authorization token.',
      );
    }

    try {
      const decoded: any = verifyJwt(token);
      if (!isAdminRole(decoded?.role)) {
        throw new ForbiddenException(
          'Access Denied: Administrative clearance required for this operation.',
        );
      }
      request.adminUser = decoded;
      return true;
    } catch (err: any) {
      if (err instanceof ForbiddenException) {
        throw err;
      }
      throw new UnauthorizedException('Invalid or expired executive authorization token.');
    }
  }
}
