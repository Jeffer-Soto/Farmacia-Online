import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { ProductSupplierEntity } from './product-supplier.entity';

@Entity({ name: 'proveedores', schema: 'dbo' })
export class SupplierEntity {
  @PrimaryGeneratedColumn({ name: 'id_proveedor', type: 'int' })
  idProveedor!: number;

  @Column({ name: 'nombre', type: 'nvarchar', length: 150 })
  nombre!: string;

  @Column({ name: 'correo', type: 'nvarchar', length: 150, nullable: true })
  correo!: string | null;

  @Column({ name: 'telefono', type: 'nvarchar', length: 30, nullable: true })
  telefono!: string | null;

  @Column({ name: 'contacto', type: 'nvarchar', length: 150, nullable: true })
  contacto!: string | null;

  @Column({ name: 'estado', type: 'bit', default: true })
  estado!: boolean;

  @Column({ name: 'fecha_registro', type: 'datetime2', precision: 0, default: () => 'SYSUTCDATETIME()' })
  fechaRegistro!: Date;

  @OneToMany(() => ProductSupplierEntity, (association) => association.supplier)
  productAssociations!: ProductSupplierEntity[];
}
