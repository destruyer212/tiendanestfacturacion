import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Venta } from './venta.entity';

@Entity('pagos_venta')
export class PagoVenta {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  ventaId: number;

  @ManyToOne(() => Venta, (venta) => venta.pagos, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'ventaId' })
  venta: Venta;

  @Column({ type: 'varchar', length: 30 })
  metodoPago: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  monto: number;

  @Column({ type: 'varchar', length: 100, nullable: true })
  referencia: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
