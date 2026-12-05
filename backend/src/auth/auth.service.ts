import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PasswordHasher } from '@nestjs/authentication';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import {
  DataSource,
  IsNull,
  Repository,
} from 'typeorm';
import { AuthSessionEntity } from '../database/entities/auth-session.entity';
import { LoginEventEntity } from '../database/entities/login-event.entity';
import { UserEntity } from '../database/entities/user.entity';
import { RegisterCustomerDto } from '../users/dto/register-customer.dto';
import { UsersService } from '../users/users.service';
import { SignInDto } from './dto/sign-in.dto';
import { PublicUser } from './public-user';

interface TokenClaims {
  sub: string;
  type: 'access' | 'refresh';
  sid?: number;
  jti?: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  user: PublicUser;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly passwordHasher: PasswordHasher,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly dataSource: DataSource,
    @InjectRepository(AuthSessionEntity)
    private readonly sessions: Repository<AuthSessionEntity>,
    @InjectRepository(LoginEventEntity)
    private readonly loginEvents: Repository<LoginEventEntity>,
  ) {}

  async registerCustomer(dto: RegisterCustomerDto): Promise<PublicUser> {
    const passwordHash = await this.passwordHasher.hash(dto.password);
    return this.users.registerCustomer(dto, passwordHash);
  }

  async signIn(dto: SignInDto): Promise<TokenPair> {
    const credentials = await this.users.findCredentialsByEmail(dto.correo);
    const passwordMatches = await this.passwordHasher.verify(
      dto.password,
      credentials?.passwordHash,
    );

    if (
      !credentials ||
      !passwordMatches ||
      !credentials.user.estado ||
      !credentials.user.role.estado
    ) {
      await this.recordLogin(credentials?.user ?? null, dto.correo, 'fallido');
      throw new UnauthorizedException('Correo o contraseña incorrectos.');
    }

    if (this.passwordHasher.needsRehash(credentials.passwordHash)) {
      const rehashed = await this.passwordHasher.hash(dto.password);
      await this.users.updatePasswordHash(credentials.user.idUsuario, rehashed);
    }

    await this.recordLogin(credentials.user, dto.correo, 'exitoso');
    return this.createSession(credentials.user);
  }

  async refresh(refreshToken: string): Promise<TokenPair> {
    const claims = await this.verifyRefreshToken(refreshToken);
    const sessionId = claims.sid;
    const userId = Number(claims.sub);
    if (!sessionId || !Number.isSafeInteger(sessionId) || !Number.isSafeInteger(userId)) {
      throw new UnauthorizedException('El refresh token no es válido.');
    }

    const oldHash = this.hashToken(refreshToken);
    const outcome = await this.dataSource.transaction(async (manager) => {
      const sessions = manager.getRepository(AuthSessionEntity);
      const session = await sessions.findOne({
        where: { idSesion: sessionId, fechaRevocacion: IsNull() },
        relations: { user: { role: true } },
      });

      if (
        !session ||
        session.user.idUsuario !== userId ||
        session.fechaExpiracion.getTime() <= Date.now() ||
        !session.user.estado ||
        !session.user.role.estado
      ) {
        if (session && (session.fechaExpiracion.getTime() <= Date.now() || !session.user.estado || !session.user.role.estado)) {
          await sessions.update(
            { idSesion: sessionId, fechaRevocacion: IsNull() },
            { fechaRevocacion: new Date() },
          );
        }
        return { status: 'invalid' as const };
      }

      if (session.refreshTokenHash !== oldHash) {
        await sessions.update(
          { idSesion: sessionId, fechaRevocacion: IsNull() },
          { fechaRevocacion: new Date() },
        );
        return { status: 'invalid' as const };
      }

      const pair = await this.signPair(session.user, session.idSesion);
      const update = await sessions.update(
        {
          idSesion: sessionId,
          refreshTokenHash: oldHash,
          fechaRevocacion: IsNull(),
        },
        { refreshTokenHash: this.hashToken(pair.refreshToken) },
      );

      return update.affected === 1
        ? { status: 'ok' as const, pair }
        : { status: 'reused' as const };
    });

    if (outcome.status === 'reused') {
      await this.sessions.update(
        { idSesion: sessionId, fechaRevocacion: IsNull() },
        { fechaRevocacion: new Date() },
      );
    }
    if (outcome.status !== 'ok') {
      throw new UnauthorizedException('El refresh token no es válido o ya fue utilizado.');
    }
    return outcome.pair;
  }

  async signOut(refreshToken: string): Promise<void> {
    let claims: TokenClaims;
    try {
      claims = await this.verifyRefreshToken(refreshToken);
    } catch {
      return;
    }

    if (!claims.sid || !Number.isSafeInteger(Number(claims.sub))) return;
    await this.sessions.update(
      {
        idSesion: claims.sid,
        refreshTokenHash: this.hashToken(refreshToken),
        fechaRevocacion: IsNull(),
      },
      { fechaRevocacion: new Date() },
    );
  }

  private async createSession(user: UserEntity): Promise<TokenPair> {
    const placeholderHash = this.hashToken(randomBytes(32).toString('hex'));
    return this.dataSource.transaction(async (manager) => {
      const sessions = manager.getRepository(AuthSessionEntity);
      const saved = await sessions.save(
        sessions.create({
          user: Object.assign(new UserEntity(), { idUsuario: user.idUsuario }),
          refreshTokenHash: placeholderHash,
          fechaExpiracion: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          fechaRevocacion: null,
        }),
      );
      const pair = await this.signPair(user, saved.idSesion);
      await sessions.update(
        { idSesion: saved.idSesion, refreshTokenHash: placeholderHash },
        { refreshTokenHash: this.hashToken(pair.refreshToken) },
      );
      return pair;
    });
  }

  private async signPair(
    user: UserEntity,
    sessionId: number,
  ): Promise<TokenPair> {
    const accessToken = await this.jwt.signAsync(
      { sub: String(user.idUsuario), type: 'access' satisfies TokenClaims['type'] },
      { secret: this.accessSecret(), expiresIn: '15m' },
    );
    const refreshToken = await this.jwt.signAsync(
      {
        sub: String(user.idUsuario),
        sid: sessionId,
        jti: randomUUID(),
        type: 'refresh' satisfies TokenClaims['type'],
      },
      { secret: this.refreshSecret(), expiresIn: '7d' },
    );

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: 15 * 60,
      user: this.users.toPublicUser(user),
    };
  }

  private async verifyRefreshToken(token: string): Promise<TokenClaims> {
    try {
      const claims = await this.jwt.verifyAsync<TokenClaims>(token, {
        secret: this.refreshSecret(),
      });
      if (claims.type !== 'refresh') throw new Error('Wrong token type');
      return claims;
    } catch {
      throw new UnauthorizedException('El refresh token no es válido o ha expirado.');
    }
  }

  private async recordLogin(
    user: { idUsuario: number } | null,
    correo: string,
    resultado: 'exitoso' | 'fallido',
  ): Promise<void> {
    await this.loginEvents.save(
      this.loginEvents.create({
        user: user ? ({ idUsuario: user.idUsuario } as never) : null,
        correoIntentado: correo.trim().toLowerCase().slice(0, 150),
        resultado,
      }),
    );
  }

  private accessSecret(): string {
    return this.getSecret('JWT_ACCESS_SECRET');
  }

  private refreshSecret(): string {
    return this.getSecret('JWT_REFRESH_SECRET');
  }

  private getSecret(name: string): string {
    const secret = this.config.getOrThrow<string>(name);
    if (Buffer.byteLength(secret, 'utf8') < 32) {
      throw new Error(`${name} debe tener al menos 32 bytes.`);
    }
    return secret;
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
