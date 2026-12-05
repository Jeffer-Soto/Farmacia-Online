import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { JwtAuthenticationGuard } from './jwt-authentication.guard';

describe('JwtAuthenticationGuard', () => {
  const makeContext = (authorization?: string, isPublic = false) => {
    const request: { headers: { authorization?: string }; user?: unknown } = { headers: {} };
    if (authorization) request.headers.authorization = authorization;
    return {
      request,
      context: {
        getHandler: jest.fn(),
        getClass: jest.fn(),
        switchToHttp: () => ({ getRequest: () => request }),
        __public: isPublic,
      } as unknown as ExecutionContext,
    };
  };

  const reflector = (isPublic: boolean) => ({ getAllAndOverride: jest.fn().mockReturnValue(isPublic) });

  it('allows public routes without parsing a token', async () => {
    const jwt = { verifyAsync: jest.fn() };
    const users = { findActiveById: jest.fn(), toPublicUser: jest.fn() };
    const guard = new JwtAuthenticationGuard(
      reflector(true) as unknown as Reflector,
      jwt as unknown as JwtService,
      users as unknown as UsersService,
      {} as ConfigService,
    );
    const { context } = makeContext();

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(jwt.verifyAsync).not.toHaveBeenCalled();
  });

  it('rejects requests without a Bearer token', async () => {
    const guard = new JwtAuthenticationGuard(
      reflector(false) as unknown as Reflector,
      {} as JwtService,
      {} as UsersService,
      {} as ConfigService,
    );

    await expect(guard.canActivate(makeContext().context)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects a correctly signed refresh token on an access-token route', async () => {
    const jwt = { verifyAsync: jest.fn().mockResolvedValue({ sub: '12', type: 'refresh' }) };
    const config = { getOrThrow: jest.fn().mockReturnValue('access-secret') };
    const guard = new JwtAuthenticationGuard(
      reflector(false) as unknown as Reflector,
      jwt as unknown as JwtService,
      {} as UsersService,
      config as unknown as ConfigService,
    );

    await expect(guard.canActivate(makeContext('Bearer signed-refresh').context))
      .rejects.toThrow('El token no es válido.');
  });

  it('loads current role and attaches the active user to the request', async () => {
    const user = { idUsuario: 12, role: { nombre: 'Dependiente' } };
    const publicUser = { idUsuario: 12, rol: 'Dependiente' };
    const jwt = { verifyAsync: jest.fn().mockResolvedValue({ sub: '12', type: 'access' }) };
    const users = {
      findActiveById: jest.fn().mockResolvedValue(user),
      toPublicUser: jest.fn().mockReturnValue(publicUser),
    };
    const guard = new JwtAuthenticationGuard(
      reflector(false) as unknown as Reflector,
      jwt as unknown as JwtService,
      users as unknown as UsersService,
      { getOrThrow: jest.fn().mockReturnValue('access-secret') } as unknown as ConfigService,
    );
    const { context, request } = makeContext('Bearer signed-access');

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(users.findActiveById).toHaveBeenCalledWith(12);
    expect(request.user).toEqual(publicUser);
  });
});
