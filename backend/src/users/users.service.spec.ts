import { Repository } from 'typeorm';
import { DataSource } from 'typeorm';
import { PasswordHasher } from '@nestjs/authentication';
import { RoleEntity } from '../database/entities/role.entity';
import { UserEntity } from '../database/entities/user.entity';
import { UsersService } from './users.service';

describe('UsersService', () => {
  const userRepository = {} as Repository<UserEntity>;
  const roleRepository = {} as Repository<RoleEntity>;
  const service = new UsersService(userRepository, roleRepository, {} as DataSource, {} as PasswordHasher);

  it('returns a public user view without password or token fields', () => {
    const user = {
      idUsuario: 12,
      nombre: 'Ana',
      apellidos: 'Vargas',
      correo: 'ana@example.com',
      telefono: null,
      passwordHash: 'must-not-leak',
      estado: true,
      fechaRegistro: new Date('2026-12-03T16:00:00.000Z'),
      role: { nombre: 'Cliente' },
    } as UserEntity;

    expect(service.toPublicUser(user)).toEqual({
      idUsuario: 12,
      nombre: 'Ana',
      apellidos: 'Vargas',
      correo: 'ana@example.com',
      telefono: null,
      estado: true,
      fechaRegistro: new Date('2026-12-03T16:00:00.000Z'),
      rol: 'Cliente',
    });
  });
});
