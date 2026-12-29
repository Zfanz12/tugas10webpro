import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';

/**
 * Guard autentikasi berbasis header `x-app-token`
 * yang wajib dibaca dari environment variable APP_API_TOKEN (fail-closed, tanpa fallback hard-coded).
 */
@Injectable()
export class ApiTokenGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const expectedToken = (process.env.APP_API_TOKEN || '').trim();
    if (!expectedToken) {
      throw new ServiceUnavailableException(
        'Konfigurasi keamanan APP_API_TOKEN belum disetel pada environment server.',
      );
    }

    const request = context.switchToHttp().getRequest<Request>();
    const tokenHeader = request.headers['x-app-token'];
    const providedToken = Array.isArray(tokenHeader)
      ? tokenHeader[0]
      : tokenHeader;

    if (!providedToken || providedToken !== expectedToken) {
      throw new UnauthorizedException(
        'Akses ditolak: header x-app-token tidak valid atau tidak ditemukan.',
      );
    }

    return true;
  }
}
