import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { PasswordHasher } from '@nestjs/authentication';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthSessionEntity } from '../database/entities/auth-session.entity';
import { LoginEventEntity } from '../database/entities/login-event.entity';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthenticationGuard } from './jwt-authentication.guard';
import { RolesGuard } from './roles.guard';

@Module({
  imports: [
    UsersModule,
    JwtModule.register({}),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }]),
    TypeOrmModule.forFeature([AuthSessionEntity, LoginEventEntity]),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtAuthenticationGuard,
    RolesGuard,
    { provide: PasswordHasher, useFactory: () => new PasswordHasher() },
    { provide: APP_GUARD, useExisting: JwtAuthenticationGuard },
    { provide: APP_GUARD, useExisting: RolesGuard },
  ],
  exports: [AuthService],
})
export class AuthModule {}
