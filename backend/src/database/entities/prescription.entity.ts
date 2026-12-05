import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { CustomerOrderEntity } from './customer-order.entity';
import { UserEntity } from './user.entity';

export type PrescriptionStatus = 'pendiente' | 'aprobada' | 'rechazada';

@Entity({ name: 'recetas_medicas', schema: 'dbo' })
export class PrescriptionEntity {
  @PrimaryGeneratedColumn({ name: 'id_receta', type: 'int' })
  idReceta!: number;

  @ManyToOne(() => CustomerOrderEntity, { nullable: false })
  @JoinColumn({ name: 'id_pedido', referencedColumnName: 'idPedido' })
  order!: CustomerOrderEntity;

  @ManyToOne(() => UserEntity, { nullable: false })
  @JoinColumn({ name: 'id_usuario', referencedColumnName: 'idUsuario' })
  customer!: UserEntity;

  @ManyToOne(() => UserEntity, { nullable: true })
  @JoinColumn({ name: 'revisada_por', referencedColumnName: 'idUsuario' })
  reviewedBy!: UserEntity | null;

  @Column({ name: 'archivo_url', type: 'nvarchar', length: 500 })
  archivoUrl!: string;

  @Column({ name: 'fecha_emision', type: 'date', nullable: true })
  fechaEmision!: string | null;

  @Column({ name: 'fecha_vencimiento', type: 'date', nullable: true })
  fechaVencimiento!: string | null;

  @Column({ name: 'fecha_revision', type: 'datetime2', precision: 0, nullable: true })
  fechaRevision!: Date | null;

  @Column({ name: 'estado', type: 'nvarchar', length: 20, default: 'pendiente' })
  estado!: PrescriptionStatus;

  @Column({ name: 'observaciones', type: 'nvarchar', length: 'MAX', nullable: true })
  observaciones!: string | null;
}
