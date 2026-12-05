import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { ProductEntity } from './product.entity';

@Entity({ name: 'marcas', schema: 'dbo' })
export class BrandEntity {
  @PrimaryGeneratedColumn({ name: 'id_marca', type: 'int' })
  idMarca!: number;

  @Column({ name: 'nombre', type: 'nvarchar', length: 100, unique: true })
  nombre!: string;

  @Column({ name: 'descripcion', type: 'nvarchar', length: 'MAX', nullable: true })
  descripcion!: string | null;

  @Column({ name: 'estado', type: 'bit', default: true })
  estado!: boolean;

  @OneToMany(() => ProductEntity, (product) => product.brand)
  products!: ProductEntity[];
}
