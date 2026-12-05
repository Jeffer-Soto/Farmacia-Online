import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PasswordHasher } from '@nestjs/authentication';
import { JwtService } from '@nestjs/jwt';
import { DataSource, Repository } from 'typeorm';
import { AuthSessionEntity } from '../database/entities/auth-session.entity';
import { LoginEventEntity } from '../database/entities/login-event.entity';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let authService: AuthService;
  let verifyPassword: jest.Mock<Promise<boolean>, [string, string | undefined]>;
  let saveLoginEvent: jest.Mock;
  let findCredentialsByEmail: jest.Mock;

  beforeEach(() => {
    verifyPassword = jest.fn<Promise<boolean>, [string, string | undefined]>();
    saveLoginEvent = jest.fn();
    findCredentialsByEmail = jest.fn();

    const users = {
      findCredentialsByEmail,
      updatePasswordHash: jest.fn(),
      toPublicUser: jest.fn(),
    } as unknown as UsersService;
    const passwordHasher = {
      verify: verifyPassword,
      needsRehash: jest.fn().mockReturnValue(false),
      hash: jest.fn(),
    } as unknown as PasswordHasher;
    const loginEvents = {
      create: jest.fn((event: unknown) => event),
      save: saveLoginEvent,
    } as unknown as Repository<LoginEventEntity>;
    const sessions = {} as Repository<AuthSessionEntity>;

    authService = new AuthService(
      users,
      passwordHasher,
      {} as JwtService,
      {} as ConfigService,
      {} as DataSource,
      sessions,
      loginEvents,
    );
  });

  it('checks a dummy password hash for an unknown email and returns a generic 401', async () => {
    findCredentialsByEmail.mockResolvedValue(null);
    verifyPassword.mockResolvedValue(false);
    saveLoginEvent.mockResolvedValue(undefined);

    await expect(
      authService.signIn({ correo: 'no-existe@example.com', password: 'password de prueba' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    expect(verifyPassword).toHaveBeenCalledWith('password de prueba', undefined);
    expect(saveLoginEvent).toHaveBeenCalledWith(
      expect.objectContaining({ resultado: 'fallido' }),
    );
  });

  it('rejects a disabled account with the same public authentication error', async () => {
    findCredentialsByEmail.mockResolvedValue({
      user: { idUsuario: 8, estado: false, role: { estado: true } },
      passwordHash: 'stored-hash',
    });
    verifyPassword.mockResolvedValue(true);
    saveLoginEvent.mockResolvedValue(undefined);

    await expect(
      authService.signIn({ correo: 'disabled@example.com', password: 'password de prueba' }),
    ).rejects.toThrow('Correo o contraseña incorrectos.');
    expect(saveLoginEvent).toHaveBeenCalledWith(
      expect.objectContaining({ resultado: 'fallido' }),
    );
  });

  it('revokes a refresh session when its role has been disabled', async () => {
    const session = {
      idSesion: 14,
      refreshTokenHash: 'stored-token-hash',
      fechaExpiracion: new Date(Date.now() + 60_000),
      user: { idUsuario: 8, estado: true, role: { estado: false } },
    };
    const sessionRepository = {
      findOne: jest.fn().mockResolvedValue(session),
      update: jest.fn().mockResolvedValue({ affected: 1 }),
    };
    const manager = { getRepository: jest.fn().mockReturnValue(sessionRepository) };
    const dataSource = { transaction: jest.fn((work: (value: unknown) => unknown) => work(manager)) };
    const jwt = {
      verifyAsync: jest.fn().mockResolvedValue({ sub: '8', sid: 14, type: 'refresh' }),
      signAsync: jest.fn(),
    };
    const config = { getOrThrow: jest.fn().mockReturnValue('refresh-secret-with-more-than-32-bytes') };
    const service = new AuthService(
      { toPublicUser: jest.fn() } as unknown as UsersService,
      {} as PasswordHasher,
      jwt as unknown as JwtService,
      config as unknown as ConfigService,
      dataSource as unknown as DataSource,
      {} as Repository<AuthSessionEntity>,
      {} as Repository<LoginEventEntity>,
    );

    await expect(service.refresh('a.valid.refresh.token'))
      .rejects.toThrow('El refresh token no es válido o ya fue utilizado.');
    expect(sessionRepository.update).toHaveBeenCalledWith(
      { idSesion: 14, fechaRevocacion: expect.anything() },
      { fechaRevocacion: expect.any(Date) },
    );
    expect(jwt.signAsync).not.toHaveBeenCalled();
  });
});
