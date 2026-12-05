import { Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { InventoryMovementEntity } from './inventory-movement.entity';
import { ProductEntity } from './product.entity';

@Entity({ name: 'lotes_inventario', schema: 'dbo' })
export class InventoryLotEntity {
  @PrimaryGeneratedColumn({ name: 'id_lote', type: 'int' })
  idLote!: number;

  @ManyToOne(() => ProductEntity, (product) => product.lots, { nullable: false })
  @JoinColumn({ name: 'id_producto', referencedColumnName: 'idProducto' })
  product!: ProductEntity;

  @Column({ name: 'numero_lote', type: 'nvarchar', length: 80 })
  numeroLote!: string;

  @Column({ name: 'fecha_vencimiento', type: 'date' })
  fechaVencimiento!: string;

  @Column({ name: 'cantidad_inicial', type: 'int' })
  cantidadInicial!: number;

  @Column({ name: 'cantidad_disponible', type: 'int' })
  cantidadDisponible!: number;

  @Column({
    name: 'fecha_ingreso',
    type: 'datetime2',
    precision: 0,
    default: () => 'SYSUTCDATETIME()',
  })
  fechaIngreso!: Date;

  @OneToMany(() => InventoryMovementEntity, (movement) => movement.lot)
  movements!: InventoryMovementEntity[];
}
