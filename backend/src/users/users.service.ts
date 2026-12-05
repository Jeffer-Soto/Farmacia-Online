import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes } from 'node:crypto';
import { DataSource, Repository } from 'typeorm';
import { AddressEntity } from '../database/entities/address.entity';
import { AuditLogEntity } from '../database/entities/audit-log.entity';
import { AuthSessionEntity } from '../database/entities/auth-session.entity';
import { CartEntity } from '../database/entities/cart.entity';
import { DeliveryEntity } from '../database/entities/delivery.entity';
import { LoginEventEntity } from '../database/entities/login-event.entity';
import { RoleEntity } from '../database/entities/role.entity';
import { UserEntity } from '../database/entities/user.entity';
import { PublicUser } from '../auth/public-user';
import { RoleName } from '../auth/role-name';
import { RegisterCustomerDto } from './dto/register-customer.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { AdminUserQueryDto, CreateManagedUserDto } from './dto/admin-user-query.dto';
import { UpdateManagedUserDto } from './dto/update-managed-user.dto';
import { ChangeOwnPasswordDto } from './dto/change-own-password.dto';

export interface UserCredentials {
  user: UserEntity;
  passwordHash: string;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly users: Repository<UserEntity>,
    @InjectRepository(RoleEntity)
    private readonly roles: Repository<RoleEntity>,
    private readonly dataSource: DataSource,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async registerCustomer(
    dto: RegisterCustomerDto,
    passwordHash: string,
  ): Promise<PublicUser> {
    const customerRole = await this.roles.findOne({
      where: { nombre: 'Cliente', estado: true },
    });

    if (!customerRole) {
      throw new InternalServerErrorException('El rol Cliente no está configurado.');
    }

    const user = this.users.create({
      role: customerRole,
      nombre: dto.nombre.trim(),
      apellidos: dto.apellidos.trim(),
      correo: dto.correo.trim().toLowerCase(),
      telefono: dto.telefono?.trim() ?? null,
      passwordHash,
      estado: true,
    });

    try {
      return this.toPublicUser(await this.users.save(user));
    } catch (error: unknown) {
      if (this.isDuplicateKey(error)) {
        throw new ConflictException('Ya existe una cuenta con ese correo.');
      }
      throw error;
    }
  }

  async findCredentialsByEmail(correo: string): Promise<UserCredentials | null> {
    const user = await this.users
      .createQueryBuilder('usuario')
      .addSelect('usuario.passwordHash')
      .leftJoinAndSelect('usuario.role', 'rol')
      .where('usuario.correoNormalizado = :correo', {
        correo: correo.trim().toLowerCase(),
      })
      .getOne();

    return user ? { user, passwordHash: user.passwordHash } : null;
  }

  async findActiveById(idUsuario: number): Promise<UserEntity | null> {
    return this.users.findOne({
      where: { idUsuario, estado: true, role: { estado: true } },
      relations: { role: true },
    });
  }

  async findPublicById(idUsuario: number): Promise<PublicUser> {
    const user = await this.findActiveById(idUsuario);
    if (!user) throw new NotFoundException('No se encontró la cuenta.');
    return this.toPublicUser(user);
  }

  async updateProfile(
    idUsuario: number,
    changes: UpdateProfileDto,
  ): Promise<PublicUser> {
    const updateResult = await this.users.update(idUsuario, {
      ...(changes.nombre === undefined ? {} : { nombre: changes.nombre.trim() }),
      ...(changes.apellidos === undefined
        ? {}
        : { apellidos: changes.apellidos.trim() }),
      ...(changes.telefono === undefined
        ? {}
        : { telefono: changes.telefono.trim() }),
    });

    if (updateResult.affected !== 1) {
      throw new NotFoundException('No se encontró la cuenta.');
    }

    return this.findPublicById(idUsuario);
  }

  async updatePasswordHash(idUsuario: number, passwordHash: string): Promise<void> {
    await this.users.update(idUsuario, { passwordHash });
  }

  async changeOwnPassword(user: PublicUser, dto: ChangeOwnPasswordDto): Promise<void> {
    const credentials = await this.verifyOwnPassword(user, dto.currentPassword);
    if (await this.passwordHasher.verify(dto.newPassword, credentials.passwordHash)) {
      throw new BadRequestException('La nueva contraseña debe ser diferente a la actual.');
    }
    const passwordHash = await this.passwordHasher.hash(dto.newPassword);
    await this.dataSource.transaction(async (manager) => {
      await manager.getRepository(UserEntity).update(user.idUsuario, { passwordHash });
      await manager.getRepository(AuthSessionEntity).createQueryBuilder()
        .update(AuthSessionEntity)
        .set({ fechaRevocacion: new Date() })
        .where('id_usuario = :userId AND fecha_revocacion IS NULL', { userId: user.idUsuario })
        .execute();
      await this.writeUserAudit(manager, user.idUsuario, 'CONTRASENA_CAMBIADA', user.idUsuario, {});
    });
  }

  async deactivateOwnAccount(user: PublicUser, password: string): Promise<void> {
    await this.verifyOwnPassword(user, password);
    await this.dataSource.transaction(async (manager) => {
      await manager.getRepository(UserEntity).update(user.idUsuario, { estado: false });
      await manager.getRepository(AuthSessionEntity).createQueryBuilder()
        .update(AuthSessionEntity)
        .set({ fechaRevocacion: new Date() })
        .where('id_usuario = :userId AND fecha_revocacion IS NULL', { userId: user.idUsuario })
        .execute();
      await this.writeUserAudit(manager, user.idUsuario, 'CUENTA_DESACTIVADA', user.idUsuario, { rol: 'Cliente' });
    });
  }

  async deleteOwnAccount(user: PublicUser, password: string): Promise<void> {
    const credentials = await this.verifyOwnPassword(user, password);
    const passwordHash = await this.passwordHasher.hash(randomBytes(48).toString('hex'));
    const deletedEmail = `eliminada+${user.idUsuario}@cuenta.invalid`;
    await this.dataSource.transaction(async (manager) => {
      await manager.getRepository(DeliveryEntity).createQueryBuilder()
        .update(DeliveryEntity)
        .set({ address: null })
        .where('id_direccion IN (SELECT id_direccion FROM dbo.direcciones WHERE id_usuario = :userId)', { userId: user.idUsuario })
        .execute();
      await manager.getRepository(CartEntity).createQueryBuilder()
        .delete()
        .from(CartEntity)
        .where('id_usuario = :userId', { userId: user.idUsuario })
        .execute();
      await manager.getRepository(AddressEntity).createQueryBuilder()
        .delete()
        .from(AddressEntity)
        .where('id_usuario = :userId', { userId: user.idUsuario })
        .execute();
      await manager.getRepository(LoginEventEntity).createQueryBuilder()
        .update(LoginEventEntity)
        .set({ correoIntentado: null })
        .where('(id_usuario = :userId OR LOWER(correo_intentado) = LOWER(:email))', { userId: user.idUsuario, email: credentials.user.correo })
        .execute();
      await manager.getRepository(AuthSessionEntity).createQueryBuilder()
        .update(AuthSessionEntity)
        .set({ fechaRevocacion: new Date() })
        .where('id_usuario = :userId AND fecha_revocacion IS NULL', { userId: user.idUsuario })
        .execute();
      await this.writeUserAudit(manager, user.idUsuario, 'CUENTA_ELIMINADA', user.idUsuario, { rol: 'Cliente' });
      await manager.getRepository(UserEntity).update(user.idUsuario, {
        nombre: 'Cuenta eliminada',
        apellidos: '',
        correo: deletedEmail,
        telefono: null,
        passwordHash,
        estado: false,
      });
    });
  }

  private async verifyOwnPassword(user: PublicUser, password: string): Promise<UserCredentials> {
    const credentials = await this.findCredentialsByEmail(user.correo);
    if (!credentials || credentials.user.idUsuario !== user.idUsuario || !(await this.passwordHasher.verify(password, credentials.passwordHash))) {
      throw new UnauthorizedException('La contraseña actual es incorrecta.');
    }
    return credentials;
  }

  async listManaged(query: AdminUserQueryDto, onlyCustomers = false) {
    const builder = this.users.createQueryBuilder('usuario').leftJoinAndSelect('usuario.role', 'rol');
    if (onlyCustomers) {
      builder.where('rol.nombre = :customerRole', { customerRole: 'Cliente' })
        .andWhere('usuario.correo NOT LIKE :deletedAccountPattern', { deletedAccountPattern: '%@cuenta.invalid' });
    }
    else if (query.rol) builder.where('rol.nombre = :role', { role: query.rol });
    else builder.where('rol.nombre != :customerRole', { customerRole: 'Cliente' });
    if (query.estado !== undefined) builder.andWhere('usuario.estado = :active', { active: query.estado });
    if (query.query?.trim()) {
      builder.andWhere(
        '(LOWER(usuario.nombre) LIKE LOWER(:search) OR LOWER(usuario.apellidos) LIKE LOWER(:search) OR LOWER(usuario.correo) LIKE LOWER(:search))',
        { search: `%${query.query.trim()}%` },
      );
    }
    const [rows, total] = await builder
      .orderBy('usuario.fechaRegistro', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();
    return { items: rows.map((user) => this.toPublicUser(user)), page: query.page, limit: query.limit, total };
  }

  async createManaged(dto: CreateManagedUserDto, actorId: number): Promise<PublicUser> {
    const role = await this.roles.findOne({ where: { nombre: dto.rol, estado: true } });
    if (!role) throw new NotFoundException('El rol seleccionado no está activo.');
    const passwordHash = await this.passwordHasher.hash(dto.password);
    const user = this.users.create({
      role,
      nombre: dto.nombre.trim(),
      apellidos: dto.apellidos.trim(),
      correo: dto.correo.trim().toLowerCase(),
      telefono: dto.telefono?.trim() || null,
      passwordHash,
      estado: true,
    });
    try {
      const saved = await this.dataSource.transaction(async (manager) => {
        const created = await manager.getRepository(UserEntity).save(user);
        await this.writeUserAudit(manager, actorId, 'USUARIO_CREADO', created.idUsuario, { rol: dto.rol });
        return created;
      });
      return this.toPublicUser(Object.assign(saved, { role }));
    } catch (error: unknown) {
      if (this.isDuplicateKey(error)) throw new ConflictException('Ya existe una cuenta con ese correo.');
      throw error;
    }
  }

  async createManagedCustomer(dto: RegisterCustomerDto, actorId: number): Promise<PublicUser> {
    const role = await this.roles.findOne({ where: { nombre: 'Cliente', estado: true } });
    if (!role) throw new NotFoundException('El rol Cliente no está activo.');
    const passwordHash = await this.passwordHasher.hash(dto.password);
    const user = this.users.create({
      role,
      nombre: dto.nombre.trim(),
      apellidos: dto.apellidos.trim(),
      correo: dto.correo.trim().toLowerCase(),
      telefono: dto.telefono?.trim() || null,
      passwordHash,
      estado: true,
    });
    try {
      const saved = await this.dataSource.transaction(async (manager) => {
        const created = await manager.getRepository(UserEntity).save(user);
        await this.writeUserAudit(manager, actorId, 'USUARIO_CREADO', created.idUsuario, { rol: 'Cliente' });
        return created;
      });
      return this.toPublicUser(Object.assign(saved, { role }));
    } catch (error: unknown) {
      if (this.isDuplicateKey(error)) throw new ConflictException('Ya existe una cuenta con ese correo.');
      throw error;
    }
  }

  async updateManaged(
    idUsuario: number,
    actorId: number,
    dto: UpdateManagedUserDto,
    expectedRole?: RoleName,
  ): Promise<PublicUser> {
    const changes = Object.keys(dto).filter((key) => (dto as unknown as Record<string, unknown>)[key] !== undefined);
    if (changes.length === 0) throw new ConflictException('Indique al menos un dato para actualizar.');
    if (idUsuario === actorId && (dto.estado === false || dto.rol !== undefined)) {
      throw new ConflictException('No puede desactivar su cuenta ni cambiar su propio rol.');
    }

    try {
      await this.dataSource.transaction(async (manager) => {
        const users = manager.getRepository(UserEntity);
        const user = await users.findOne({ where: { idUsuario }, relations: { role: true } });
        if (!user) throw new NotFoundException('No se encontró la cuenta.');
        if (expectedRole && user.role.nombre !== expectedRole) throw new NotFoundException('No se encontró el cliente.');
        const previous = { rol: user.role.nombre, estado: user.estado };
        if (dto.rol !== undefined) {
          const role = await manager.getRepository(RoleEntity).findOne({ where: { nombre: dto.rol, estado: true } });
          if (!role) throw new NotFoundException('El rol seleccionado no está activo.');
          user.role = role;
        }
        if (dto.nombre !== undefined) user.nombre = dto.nombre.trim();
        if (dto.apellidos !== undefined) user.apellidos = dto.apellidos.trim();
        if (dto.correo !== undefined) user.correo = dto.correo.trim().toLowerCase();
        if (dto.telefono !== undefined) user.telefono = dto.telefono.trim() || null;
        if (dto.estado !== undefined) user.estado = dto.estado;
        await users.save(user);
        if (dto.estado === false) {
          await manager.getRepository(AuthSessionEntity).createQueryBuilder()
            .update(AuthSessionEntity)
            .set({ fechaRevocacion: new Date() })
            .where('id_usuario = :idUsuario AND fecha_revocacion IS NULL', { idUsuario })
            .execute();
        }
        await this.writeUserAudit(manager, actorId, 'USUARIO_ACTUALIZADO', idUsuario, {
          anterior: previous,
          nuevo: { rol: user.role.nombre, estado: user.estado },
          campos: changes,
        });
      });
    } catch (error: unknown) {
      if (this.isDuplicateKey(error)) throw new ConflictException('Ya existe una cuenta con ese correo.');
      throw error;
    }
    const updated = await this.users.findOne({ where: { idUsuario }, relations: { role: true } });
    if (!updated) throw new NotFoundException('No se encontró la cuenta.');
    return this.toPublicUser(updated);
  }

  private async writeUserAudit(
    manager: import('typeorm').EntityManager,
    actorId: number,
    action: string,
    targetId: number,
    details: Record<string, unknown>,
  ): Promise<void> {
    const audit = manager.getRepository(AuditLogEntity);
    await audit.save(audit.create({
      actor: Object.assign(new UserEntity(), { idUsuario: actorId }),
      accion: action,
      entidad: 'usuarios',
      idRegistro: targetId,
      detalles: JSON.stringify(details),
    }));
  }

  toPublicUser(user: UserEntity): PublicUser {
    return {
      idUsuario: user.idUsuario,
      nombre: user.nombre,
      apellidos: user.apellidos,
      correo: user.correo,
      telefono: user.telefono,
      estado: user.estado,
      fechaRegistro: user.fechaRegistro,
      rol: user.role.nombre as RoleName,
    };
  }

  private isDuplicateKey(error: unknown): boolean {
    let current: unknown = error;
    const visited = new Set<object>();

    while (current && typeof current === 'object' && !visited.has(current)) {
      visited.add(current);
      const candidate = current as {
        number?: number;
        driverError?: { number?: number };
        cause?: unknown;
      };
      const sqlNumber = candidate.driverError?.number ?? candidate.number;
      if (sqlNumber === 2601 || sqlNumber === 2627) return true;
      current = candidate.cause;
    }

    return false;
  }
}
