import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { ProductEntity } from './product.entity';
import { SaleEntity } from './sale.entity';

@Entity({ name: 'venta_detalle', schema: 'dbo' })
export class SaleItemEntity {
  @PrimaryGeneratedColumn({ name: 'id_detalle_venta', type: 'int' })
  idDetalleVenta!: number;

  @ManyToOne(() => SaleEntity, (sale) => sale.items, { nullable: false })
  @JoinColumn({ name: 'id_venta', referencedColumnName: 'idVenta' })
  sale!: SaleEntity;

  @ManyToOne(() => ProductEntity, { nullable: false })
  @JoinColumn({ name: 'id_producto', referencedColumnName: 'idProducto' })
  product!: ProductEntity;

  @Column({ name: 'cantidad', type: 'int' })
  cantidad!: number;

  @Column({ name: 'precio_unitario', type: 'decimal', precision: 12, scale: 2 })
  precioUnitario!: string;

  @Column({ name: 'subtotal', type: 'decimal', precision: 12, scale: 2, insert: false, update: false })
  subtotal!: string;
}
