import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { UserEntity } from './user.entity';

@Entity({ name: 'auditoria', schema: 'dbo' })
export class AuditLogEntity {
  @PrimaryGeneratedColumn({ name: 'id_auditoria', type: 'bigint' })
  idAuditoria!: number;

  @ManyToOne(() => UserEntity, { nullable: true })
  @JoinColumn({ name: 'id_usuario', referencedColumnName: 'idUsuario' })
  actor!: UserEntity | null;

  @Column({ name: 'accion', type: 'nvarchar', length: 80 })
  accion!: string;

  @Column({ name: 'entidad', type: 'nvarchar', length: 80 })
  entidad!: string;

  @Column({ name: 'id_registro', type: 'int', nullable: true })
  idRegistro!: number | null;

  @Column({ name: 'detalles', type: 'nvarchar', length: 'MAX', nullable: true })
  detalles!: string | null;

  @Column({
    name: 'fecha_evento',
    type: 'datetime2',
    precision: 0,
    default: () => 'SYSUTCDATETIME()',
  })
  fechaEvento!: Date;
}
