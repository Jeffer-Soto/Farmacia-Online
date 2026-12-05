import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import { UsersService } from '../users/users.service';
import { IS_PUBLIC_ROUTE } from './decorators/public.decorator';
import { PublicUser } from './public-user';

type AuthenticatedRequest = Request & { user?: PublicUser };

@Injectable()
export class JwtAuthenticationGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly users: UsersService,
    private readonly config: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_ROUTE, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authorization = request.headers.authorization;
    if (!authorization?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Se requiere autenticación.');
    }

    let claims: Record<string, unknown>;
    try {
      claims = await this.jwt.verifyAsync<Record<string, unknown>>(
        authorization.slice('Bearer '.length),
        { secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET') },
      );
    } catch {
      throw new UnauthorizedException('El token no es válido o ha expirado.');
    }

    const userId = Number(claims.sub);
    if (!Number.isSafeInteger(userId) || claims.type !== 'access') {
      throw new UnauthorizedException('El token no es válido.');
    }

    const user = await this.users.findActiveById(userId);
    if (!user) throw new UnauthorizedException('El token no es válido.');
    request.user = this.users.toPublicUser(user);
    return true;
  }
}
