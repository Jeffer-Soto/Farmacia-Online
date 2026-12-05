import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { ProductEntity } from './product.entity';

@Entity({ name: 'categorias', schema: 'dbo' })
export class CategoryEntity {
  @PrimaryGeneratedColumn({ name: 'id_categoria', type: 'int' })
  idCategoria!: number;

  @Column({ name: 'nombre', type: 'nvarchar', length: 100, unique: true })
  nombre!: string;

  @Column({ name: 'descripcion', type: 'nvarchar', length: 'MAX', nullable: true })
  descripcion!: string | null;

  @Column({ name: 'estado', type: 'bit', default: true })
  estado!: boolean;

  @OneToMany(() => ProductEntity, (product) => product.category)
  products!: ProductEntity[];
}
