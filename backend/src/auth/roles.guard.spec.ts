import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  const actor = { idUsuario: 12, rol: 'Dependiente' as const };
  const context = (user: typeof actor | undefined): ExecutionContext => ({
    getHandler: jest.fn(),
    getClass: jest.fn(),
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext);

  it('allows routes without role metadata', () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(undefined) };
    expect(new RolesGuard(reflector as unknown as Reflector).canActivate(context(undefined))).toBe(true);
  });

  it('allows an actor whose role is explicitly listed', () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(['Administrador', 'Dependiente']) };
    expect(new RolesGuard(reflector as unknown as Reflector).canActivate(context(actor))).toBe(true);
  });

  it('denies an actor whose role is not listed', () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(['Administrador']) };
    expect(new RolesGuard(reflector as unknown as Reflector).canActivate(context(actor))).toBe(false);
  });

  it('denies an unauthenticated actor on a protected role route', () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(['Dependiente']) };
    expect(new RolesGuard(reflector as unknown as Reflector).canActivate(context(undefined))).toBe(false);
  });
});
