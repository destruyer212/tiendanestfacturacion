import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Proveedor } from '../../proveedores/entities/proveedor.entity';
import { Compra } from './compra.entity';

@Entity('pagos_proveedor')
export class PagoProveedor {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  proveedorId: number;

  @ManyToOne(() => Proveedor)
  @JoinColumn({ name: 'proveedorId' })
  proveedor: Proveedor;

  @Column({ nullable: true })
  compraId: number | null;

  @ManyToOne(() => Compra, { nullable: true })
  @JoinColumn({ name: 'compraId' })
  compra: Compra | null;

  @CreateDateColumn()
  fecha: Date;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  monto: number;

  @Column({ length: 30 })
  metodoPago: string;

  @Column({ length: 100, nullable: true })
  referencia: string | null;

  @Column({ type: 'text', nullable: true })
  observaciones: string | null;
}

