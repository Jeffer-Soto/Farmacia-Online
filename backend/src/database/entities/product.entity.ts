import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { BrandEntity } from './brand.entity';
import { CategoryEntity } from './category.entity';
import { InventoryLotEntity } from './inventory-lot.entity';
import { CartItemEntity } from './cart-item.entity';
import { OrderItemEntity } from './order-item.entity';
import { ProductSupplierEntity } from './product-supplier.entity';

@Entity({ name: 'productos', schema: 'dbo' })
export class ProductEntity {
  @PrimaryGeneratedColumn({ name: 'id_producto', type: 'int' })
  idProducto!: number;

  @ManyToOne(() => CategoryEntity, (category) => category.products, { nullable: false })
  @JoinColumn({ name: 'id_categoria', referencedColumnName: 'idCategoria' })
  category!: CategoryEntity;

  @ManyToOne(() => BrandEntity, (brand) => brand.products, { nullable: true })
  @JoinColumn({ name: 'id_marca', referencedColumnName: 'idMarca' })
  brand!: BrandEntity | null;

  @Column({ name: 'codigo', type: 'nvarchar', length: 50, unique: true })
  codigo!: string;

  @Column({ name: 'nombre', type: 'nvarchar', length: 150 })
  nombre!: string;

  @Column({ name: 'descripcion', type: 'nvarchar', length: 'MAX', nullable: true })
  descripcion!: string | null;

  @Column({ name: 'precio', type: 'decimal', precision: 12, scale: 2 })
  precio!: string;

  @Column({ name: 'cantidad_minima', type: 'int', default: 0 })
  cantidadMinima!: number;

  @Column({ name: 'requiere_receta', type: 'bit', default: false })
  requiereReceta!: boolean;

  @Column({ name: 'imagen_url', type: 'nvarchar', length: 500, nullable: true })
  imagenUrl!: string | null;

  @Column({ name: 'estado', type: 'bit', default: true })
  estado!: boolean;

  @Column({
    name: 'fecha_registro',
    type: 'datetime2',
    precision: 0,
    default: () => 'SYSUTCDATETIME()',
  })
  fechaRegistro!: Date;

  @OneToMany(() => InventoryLotEntity, (lot) => lot.product)
  lots!: InventoryLotEntity[];

  @OneToMany(() => CartItemEntity, (item) => item.product)
  cartItems!: CartItemEntity[];

  @OneToMany(() => OrderItemEntity, (item) => item.product)
  orderItems!: OrderItemEntity[];

  @OneToMany(() => ProductSupplierEntity, (association) => association.product)
  supplierAssociations!: ProductSupplierEntity[];
}
