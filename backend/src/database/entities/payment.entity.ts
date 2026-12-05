import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { CustomerOrderEntity } from './customer-order.entity';

export type PaymentMethod = 'tarjeta_simulada' | 'sinpe_simulado' | 'contra_entrega' | 'pago_sucursal';
export type PaymentStatus = 'pendiente' | 'aprobado' | 'rechazado' | 'reembolsado';

@Entity({ name: 'pagos', schema: 'dbo' })
export class PaymentEntity {
  @PrimaryGeneratedColumn({ name: 'id_pago', type: 'int' })
  idPago!: number;

  @ManyToOne(() => CustomerOrderEntity, (order) => order.payments, { nullable: true })
  @JoinColumn({ name: 'id_pedido', referencedColumnName: 'idPedido' })
  order!: CustomerOrderEntity | null;

  @Column({ name: 'id_venta', type: 'int', nullable: true })
  saleId!: number | null;

  @Column({ name: 'monto', type: 'decimal', precision: 12, scale: 2 })
  monto!: string;

  @Column({ name: 'metodo_pago', type: 'nvarchar', length: 30 })
  metodoPago!: PaymentMethod;

  @Column({ name: 'estado', type: 'nvarchar', length: 20, default: 'pendiente' })
  estado!: PaymentStatus;

  @Column({ name: 'referencia', type: 'nvarchar', length: 100, nullable: true })
  referencia!: string | null;

  @Column({ name: 'fecha_pago', type: 'datetime2', precision: 0, default: () => 'SYSUTCDATETIME()' })
  fechaPago!: Date;
}
