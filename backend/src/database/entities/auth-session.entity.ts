import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { UserEntity } from './user.entity';

@Entity({ name: 'sesiones', schema: 'dbo' })
export class AuthSessionEntity {
  @PrimaryGeneratedColumn({ name: 'id_sesion', type: 'bigint' })
  idSesion!: number;

  @ManyToOne(() => UserEntity, { nullable: false })
  @JoinColumn({ name: 'id_usuario', referencedColumnName: 'idUsuario' })
  user!: UserEntity;

  @Column({ name: 'refresh_token_hash', type: 'nvarchar', length: 255, unique: true })
  refreshTokenHash!: string;

  @Column({
    name: 'fecha_creacion',
    type: 'datetime2',
    precision: 0,
    default: () => 'SYSUTCDATETIME()',
  })
  fechaCreacion!: Date;

  @Column({ name: 'fecha_expiracion', type: 'datetime2', precision: 0 })
  fechaExpiracion!: Date;

  @Column({ name: 'fecha_revocacion', type: 'datetime2', precision: 0, nullable: true })
  fechaRevocacion!: Date | null;
}
