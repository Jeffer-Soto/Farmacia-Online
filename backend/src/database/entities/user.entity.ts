import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { RoleEntity } from './role.entity';

@Entity({ name: 'usuarios', schema: 'dbo' })
export class UserEntity {
  @PrimaryGeneratedColumn({ name: 'id_usuario', type: 'int' })
  idUsuario!: number;

  @ManyToOne(() => RoleEntity, (role) => role.users, { nullable: false })
  @JoinColumn({ name: 'id_rol', referencedColumnName: 'idRol' })
  role!: RoleEntity;

  @Column({ name: 'nombre', type: 'nvarchar', length: 100 })
  nombre!: string;

  @Column({ name: 'apellidos', type: 'nvarchar', length: 100 })
  apellidos!: string;

  @Column({ name: 'correo', type: 'nvarchar', length: 150 })
  correo!: string;

  @Column({
    name: 'correo_normalizado',
    type: 'nvarchar',
    length: 150,
    nullable: true,
    select: false,
    insert: false,
    update: false,
  })
  correoNormalizado!: string | null;

  @Column({ name: 'telefono', type: 'nvarchar', length: 20, nullable: true })
  telefono!: string | null;

  @Column({ name: 'password_hash', type: 'nvarchar', length: 255, select: false })
  passwordHash!: string;

  @Column({ name: 'estado', type: 'bit', default: true })
  estado!: boolean;

  @Column({
    name: 'fecha_registro',
    type: 'datetime2',
    precision: 0,
    default: () => 'SYSUTCDATETIME()',
  })
  fechaRegistro!: Date;
}
