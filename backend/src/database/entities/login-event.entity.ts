import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { UserEntity } from './user.entity';

@Entity({ name: 'ingresos_sesion', schema: 'dbo' })
export class LoginEventEntity {
  @PrimaryGeneratedColumn({ name: 'id_ingreso', type: 'bigint' })
  idIngreso!: number;

  @ManyToOne(() => UserEntity, { nullable: true })
  @JoinColumn({ name: 'id_usuario', referencedColumnName: 'idUsuario' })
  user!: UserEntity | null;

  @Column({ name: 'correo_intentado', type: 'nvarchar', length: 150, nullable: true })
  correoIntentado!: string | null;

  @Column({ name: 'resultado', type: 'nvarchar', length: 15 })
  resultado!: 'exitoso' | 'fallido';

  @Column({
    name: 'fecha_ingreso',
    type: 'datetime2',
    precision: 0,
    default: () => 'SYSUTCDATETIME()',
  })
  fechaIngreso!: Date;
}
