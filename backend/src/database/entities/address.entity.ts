import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { UserEntity } from './user.entity';

@Entity({ name: 'direcciones', schema: 'dbo' })
export class AddressEntity {
  @PrimaryGeneratedColumn({ name: 'id_direccion', type: 'int' })
  idDireccion!: number;

  @ManyToOne(() => UserEntity, { nullable: false })
  @JoinColumn({ name: 'id_usuario', referencedColumnName: 'idUsuario' })
  user!: UserEntity;

  @Column({ name: 'provincia', type: 'nvarchar', length: 100 })
  provincia!: string;

  @Column({ name: 'canton', type: 'nvarchar', length: 100 })
  canton!: string;

  @Column({ name: 'distrito', type: 'nvarchar', length: 100 })
  distrito!: string;

  @Column({ name: 'direccion_exacta', type: 'nvarchar', length: 255 })
  direccionExacta!: string;

  @Column({ name: 'codigo_postal', type: 'nvarchar', length: 20, nullable: true })
  codigoPostal!: string | null;

  @Column({ name: 'referencia', type: 'nvarchar', length: 255, nullable: true })
  referencia!: string | null;

  @Column({ name: 'estado', type: 'bit', default: true })
  estado!: boolean;
}
