import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import type { Request } from 'express';

@Injectable()
export class ApiTokenGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const raw = request.headers['x-auth-token'];
    const token = Array.isArray(raw) ? raw[0] : raw;
    if (!token) {
      throw new UnauthorizedException('Missing x-auth-token header');
    }
    const expected = process.env.API_TOKEN || 'parcial2-token';
    if (token !== expected) {
      throw new ForbiddenException('Invalid token');
    }
    return true;
  }
}
