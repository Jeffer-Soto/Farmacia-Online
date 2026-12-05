import { Module } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RoleEntity } from '../database/entities/role.entity';
import { UserEntity } from '../database/entities/user.entity';
import { AuditLogEntity } from '../database/entities/audit-log.entity';
import { AuthSessionEntity } from '../database/entities/auth-session.entity';
import { AdminCustomersController, AdminUsersController, UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  imports: [TypeOrmModule.forFeature([UserEntity, RoleEntity, AuditLogEntity, AuthSessionEntity])],
  controllers: [UsersController, AdminUsersController, AdminCustomersController],
  providers: [UsersService, { provide: PasswordHasher, useFactory: () => new PasswordHasher() }],
  exports: [UsersService],
})
export class UsersModule {}
