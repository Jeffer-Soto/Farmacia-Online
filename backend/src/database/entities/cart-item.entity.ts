import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { CartEntity } from './cart.entity';
import { ProductEntity } from './product.entity';

@Entity({ name: 'carrito_detalle', schema: 'dbo' })
@Unique('uq_carrito_producto', ['cart', 'product'])
export class CartItemEntity {
  @PrimaryGeneratedColumn({ name: 'id_detalle_carrito', type: 'int' })
  idDetalleCarrito!: number;

  @ManyToOne(() => CartEntity, (cart) => cart.items, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'id_carrito', referencedColumnName: 'idCarrito' })
  cart!: CartEntity;

  @ManyToOne(() => ProductEntity, (product) => product.cartItems, { nullable: false })
  @JoinColumn({ name: 'id_producto', referencedColumnName: 'idProducto' })
  product!: ProductEntity;

  @Column({ name: 'cantidad', type: 'int', default: 1 })
  cantidad!: number;
}
