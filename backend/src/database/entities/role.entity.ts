import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { UserEntity } from './user.entity';

@Entity({ name: 'roles', schema: 'dbo' })
export class RoleEntity {
  @PrimaryGeneratedColumn({ name: 'id_rol', type: 'int' })
  idRol!: number;

  @Column({ name: 'nombre', type: 'nvarchar', length: 50, unique: true })
  nombre!: string;

  @Column({ name: 'descripcion', type: 'nvarchar', length: 150, nullable: true })
  descripcion!: string | null;

  @Column({ name: 'estado', type: 'bit', default: true })
  estado!: boolean;

  @OneToMany(() => UserEntity, (user) => user.role)
  users!: UserEntity[];
}
