import { Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { CartItemEntity } from './cart-item.entity';
import { UserEntity } from './user.entity';

@Entity({ name: 'carritos', schema: 'dbo' })
export class CartEntity {
  @PrimaryGeneratedColumn({ name: 'id_carrito', type: 'int' })
  idCarrito!: number;

  @ManyToOne(() => UserEntity, { nullable: false })
  @JoinColumn({ name: 'id_usuario', referencedColumnName: 'idUsuario' })
  user!: UserEntity;

  @Column({ name: 'estado', type: 'nvarchar', length: 20, default: 'activo' })
  estado!: 'activo' | 'convertido' | 'abandonado';

  @Column({ name: 'fecha_creacion', type: 'datetime2', precision: 0, default: () => 'SYSUTCDATETIME()' })
  fechaCreacion!: Date;

  @OneToMany(() => CartItemEntity, (item) => item.cart)
  items!: CartItemEntity[];
}
