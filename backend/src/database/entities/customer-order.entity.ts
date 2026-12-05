import { Column, Entity, JoinColumn, ManyToOne, OneToMany, OneToOne, PrimaryGeneratedColumn } from 'typeorm';
import { DeliveryEntity } from './delivery.entity';
import { OrderItemEntity } from './order-item.entity';
import { PaymentEntity } from './payment.entity';
import { UserEntity } from './user.entity';

export const ORDER_STATUSES = [
  'pendiente_validacion', 'pendiente_pago', 'pagado', 'preparando',
  'listo_retiro', 'enviado', 'entregado', 'cancelado',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

@Entity({ name: 'pedidos', schema: 'dbo' })
export class CustomerOrderEntity {
  @PrimaryGeneratedColumn({ name: 'id_pedido', type: 'int' })
  idPedido!: number;

  @ManyToOne(() => UserEntity, { nullable: false })
  @JoinColumn({ name: 'id_usuario', referencedColumnName: 'idUsuario' })
  customer!: UserEntity;

  @Column({ name: 'fecha_pedido', type: 'datetime2', precision: 0, default: () => 'SYSUTCDATETIME()' })
  fechaPedido!: Date;

  @Column({ name: 'subtotal', type: 'decimal', precision: 12, scale: 2, default: 0 })
  subtotal!: string;

  @Column({ name: 'costo_envio', type: 'decimal', precision: 12, scale: 2, default: 0 })
  costoEnvio!: string;

  @Column({ name: 'total', type: 'decimal', precision: 12, scale: 2, default: 0 })
  total!: string;

  @Column({ name: 'estado', type: 'nvarchar', length: 30, default: 'pendiente_validacion' })
  estado!: OrderStatus;

  @Column({ name: 'observaciones', type: 'nvarchar', length: 'MAX', nullable: true })
  observaciones!: string | null;

  @OneToMany(() => OrderItemEntity, (item) => item.order)
  items!: OrderItemEntity[];

  @OneToMany(() => PaymentEntity, (payment) => payment.order)
  payments!: PaymentEntity[];

  @OneToOne(() => DeliveryEntity, (delivery) => delivery.order)
  delivery!: DeliveryEntity;
}
