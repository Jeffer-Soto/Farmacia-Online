import { Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { SaleItemEntity } from './sale-item.entity';
import { UserEntity } from './user.entity';

@Entity({ name: 'ventas', schema: 'dbo' })
export class SaleEntity {
  @PrimaryGeneratedColumn({ name: 'id_venta', type: 'int' })
  idVenta!: number;

  @ManyToOne(() => UserEntity, { nullable: true })
  @JoinColumn({ name: 'id_cliente', referencedColumnName: 'idUsuario' })
  customer!: UserEntity | null;

  @ManyToOne(() => UserEntity, { nullable: false })
  @JoinColumn({ name: 'id_empleado', referencedColumnName: 'idUsuario' })
  employee!: UserEntity;

  @Column({ name: 'fecha_venta', type: 'datetime2', precision: 0, default: () => 'SYSUTCDATETIME()' })
  fechaVenta!: Date;

  @Column({ name: 'subtotal', type: 'decimal', precision: 12, scale: 2 })
  subtotal!: string;

  @Column({ name: 'total', type: 'decimal', precision: 12, scale: 2 })
  total!: string;

  @Column({ name: 'estado', type: 'nvarchar', length: 20, default: 'completada' })
  estado!: 'completada' | 'anulada';

  @OneToMany(() => SaleItemEntity, (item) => item.sale)
  items!: SaleItemEntity[];
}
