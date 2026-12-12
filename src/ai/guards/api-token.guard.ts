import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';

/**
 * Guard autentikasi sederhana berbasis header `x-app-token`
 * untuk melindungi endpoint AI agar tidak dapat diakses tanpa otorisasi aplikasi.
 */
@Injectable()
export class ApiTokenGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const tokenHeader = request.headers['x-app-token'];
    const providedToken = Array.isArray(tokenHeader)
      ? tokenHeader[0]
      : tokenHeader;

    const expectedToken =
      process.env.APP_API_TOKEN || 'simaha-tugas13-secret';

    if (!providedToken || providedToken !== expectedToken) {
      throw new UnauthorizedException(
        'Akses ditolak: header x-app-token tidak valid atau tidak ditemukan.',
      );
    }

    return true;
  }
}
