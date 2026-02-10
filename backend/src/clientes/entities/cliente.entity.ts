import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { Venta } from '../../ventas/entities/venta.entity';

@Entity('clientes')
export class Cliente {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 100 })
  nombre: string;

  @Column({ length: 100, nullable: true })
  apellido: string;

  @Column({ type: 'enum', enum: ['NATURAL', 'JURIDICA'], default: 'NATURAL' })
  tipoCliente: 'NATURAL' | 'JURIDICA';

  @Column({ length: 20, nullable: true, unique: true })
  dni: string | null;

  @Column({ length: 20, nullable: true, unique: true })
  ruc: string | null;

  @Column({ length: 200, nullable: true })
  razonSocial: string | null;

  @Column({ length: 20, nullable: true, unique: true })
  telefono: string | null;

  @Column({ length: 100, nullable: true, unique: true })
  email: string | null;

  @Column({ length: 200, nullable: true })
  direccion: string | null;

  @Column({ default: true })
  activo: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => Venta, (venta) => venta.cliente)
  ventas: Venta[];
}
