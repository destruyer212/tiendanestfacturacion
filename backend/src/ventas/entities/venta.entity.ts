import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { Cliente } from '../../clientes/entities/cliente.entity';
import { DetalleVenta } from './detalle-venta.entity';
import { PagoVenta } from './pago-venta.entity';

@Entity('ventas')
export class Venta {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 50, unique: true })
  numeroFactura: string;

  @Column({
    type: 'enum',
    enum: ['BOLETA', 'FACTURA', 'BOLETA_SIMPLE'],
    default: 'BOLETA_SIMPLE',
  })
  tipoComprobante: 'BOLETA' | 'FACTURA' | 'BOLETA_SIMPLE';

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  subtotal: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  impuesto: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  total: number;

  @Column({ type: 'varchar', length: 20, default: 'EFECTIVO', nullable: true })
  metodoPago: string | null; // Mantener para compatibilidad, pero usar pagos múltiples

  @Column({ type: 'text', nullable: true })
  observaciones: string;

  @Column({
    type: 'enum',
    enum: ['ACTIVA', 'ANULADA'],
    default: 'ACTIVA',
  })
  estado: 'ACTIVA' | 'ANULADA';

  @Column({ nullable: true })
  clienteId: number;

  @ManyToOne(() => Cliente, (cliente) => cliente.ventas, { nullable: true, onDelete: 'SET NULL', onUpdate: 'CASCADE' })
  @JoinColumn({ name: 'clienteId' })
  cliente: Cliente;

  @OneToMany(() => DetalleVenta, (detalle) => detalle.venta, { cascade: true })
  detalles: DetalleVenta[];

  @OneToMany(() => PagoVenta, (pago) => pago.venta, { cascade: true })
  pagos: PagoVenta[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
