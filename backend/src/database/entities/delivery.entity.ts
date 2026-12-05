import { Column, Entity, JoinColumn, ManyToOne, OneToOne, PrimaryGeneratedColumn } from 'typeorm';
import { AddressEntity } from './address.entity';
import { CustomerOrderEntity } from './customer-order.entity';

export type DeliveryMethod = 'retiro_sucursal' | 'envio_domicilio';
export type DeliveryStatus = 'pendiente' | 'preparando' | 'listo_retiro' | 'en_camino' | 'entregado' | 'cancelado';

@Entity({ name: 'entregas', schema: 'dbo' })
export class DeliveryEntity {
  @PrimaryGeneratedColumn({ name: 'id_entrega', type: 'int' })
  idEntrega!: number;

  @OneToOne(() => CustomerOrderEntity, (order) => order.delivery, { nullable: false })
  @JoinColumn({ name: 'id_pedido', referencedColumnName: 'idPedido' })
  order!: CustomerOrderEntity;

  @ManyToOne(() => AddressEntity, { nullable: true })
  @JoinColumn({ name: 'id_direccion', referencedColumnName: 'idDireccion' })
  address!: AddressEntity | null;

  @Column({ name: 'metodo', type: 'nvarchar', length: 20 })
  metodo!: DeliveryMethod;

  @Column({ name: 'estado', type: 'nvarchar', length: 25, default: 'pendiente' })
  estado!: DeliveryStatus;

  @Column({ name: 'fecha_actualizacion', type: 'datetime2', precision: 0, default: () => 'SYSUTCDATETIME()' })
  fechaActualizacion!: Date;

  @Column({ name: 'observaciones', type: 'nvarchar', length: 500, nullable: true })
  observaciones!: string | null;
}
