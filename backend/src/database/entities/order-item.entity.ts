import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { CustomerOrderEntity } from './customer-order.entity';
import { ProductEntity } from './product.entity';

@Entity({ name: 'pedido_detalle', schema: 'dbo' })
export class OrderItemEntity {
  @PrimaryGeneratedColumn({ name: 'id_detalle_pedido', type: 'int' })
  idDetallePedido!: number;

  @ManyToOne(() => CustomerOrderEntity, (order) => order.items, { nullable: false })
  @JoinColumn({ name: 'id_pedido', referencedColumnName: 'idPedido' })
  order!: CustomerOrderEntity;

  @ManyToOne(() => ProductEntity, (product) => product.orderItems, { nullable: false })
  @JoinColumn({ name: 'id_producto', referencedColumnName: 'idProducto' })
  product!: ProductEntity;

  @Column({ name: 'id_receta', type: 'int', nullable: true })
  idReceta!: number | null;

  @Column({ name: 'nombre_producto', type: 'nvarchar', length: 150 })
  nombreProducto!: string;

  @Column({ name: 'cantidad', type: 'int' })
  cantidad!: number;

  @Column({ name: 'precio_unitario', type: 'decimal', precision: 12, scale: 2 })
  precioUnitario!: string;

  @Column({ name: 'subtotal', type: 'decimal', precision: 12, scale: 2, insert: false, update: false })
  subtotal!: string;
}
