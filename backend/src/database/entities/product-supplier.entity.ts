import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { ProductEntity } from './product.entity';
import { SupplierEntity } from './supplier.entity';

@Entity({ name: 'producto_proveedor', schema: 'dbo' })
export class ProductSupplierEntity {
  @PrimaryColumn({ name: 'id_producto', type: 'int' })
  productId!: number;

  @PrimaryColumn({ name: 'id_proveedor', type: 'int' })
  supplierId!: number;

  @ManyToOne(() => ProductEntity, (product) => product.supplierAssociations, { nullable: false })
  @JoinColumn({ name: 'id_producto', referencedColumnName: 'idProducto' })
  product!: ProductEntity;

  @ManyToOne(() => SupplierEntity, (supplier) => supplier.productAssociations, { nullable: false })
  @JoinColumn({ name: 'id_proveedor', referencedColumnName: 'idProveedor' })
  supplier!: SupplierEntity;

  @Column({ name: 'codigo_proveedor', type: 'nvarchar', length: 80, nullable: true })
  codigoProveedor!: string | null;
}
