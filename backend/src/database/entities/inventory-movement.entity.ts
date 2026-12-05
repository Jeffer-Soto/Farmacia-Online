import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { InventoryLotEntity } from './inventory-lot.entity';
import { UserEntity } from './user.entity';

export type InventoryMovementReason = 'recepcion' | 'ajuste' | 'merma';

@Entity({ name: 'movimientos_inventario', schema: 'dbo' })
export class InventoryMovementEntity {
  @PrimaryGeneratedColumn({ name: 'id_movimiento', type: 'bigint' })
  idMovimiento!: number;

  @ManyToOne(() => InventoryLotEntity, (lot) => lot.movements, { nullable: false })
  @JoinColumn({ name: 'id_lote', referencedColumnName: 'idLote' })
  lot!: InventoryLotEntity;

  @ManyToOne(() => UserEntity, { nullable: true })
  @JoinColumn({ name: 'id_usuario', referencedColumnName: 'idUsuario' })
  actor!: UserEntity | null;

  @Column({ name: 'id_detalle_pedido', type: 'int', nullable: true })
  orderItemId!: number | null;

  @Column({ name: 'id_detalle_venta', type: 'int', nullable: true })
  saleItemId!: number | null;

  @Column({ name: 'cantidad_delta', type: 'int' })
  quantityDelta!: number;

  @Column({ name: 'motivo', type: 'nvarchar', length: 30 })
  reason!: InventoryMovementReason | 'venta_pedido' | 'venta_pos' | 'devolucion' | 'cancelacion';

  @Column({
    name: 'fecha_movimiento',
    type: 'datetime2',
    precision: 0,
    default: () => 'SYSUTCDATETIME()',
  })
  occurredAt!: Date;
}
