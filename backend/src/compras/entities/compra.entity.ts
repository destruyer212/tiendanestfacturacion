import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Proveedor } from '../../proveedores/entities/proveedor.entity';
import { OrdenCompra } from './orden-compra.entity';

export enum EstadoCompra {
  PENDIENTE = 'PENDIENTE',
  PAGADA = 'PAGADA',
  ANULADA = 'ANULADA',
}

export enum TipoDocumentoCompra {
  FACTURA = 'FACTURA',
  BOLETA = 'BOLETA',
  OTRO = 'OTRO',
}

@Entity('compras')
export class Compra {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  proveedorId: number;

  @ManyToOne(() => Proveedor)
  @JoinColumn({ name: 'proveedorId' })
  proveedor: Proveedor;

  @Column({ nullable: true })
  ordenId: number | null;

  @ManyToOne(() => OrdenCompra, { nullable: true })
  @JoinColumn({ name: 'ordenId' })
  orden: OrdenCompra | null;

  @Column({ length: 50 })
  numeroDocumento: string;

  @Column({
    type: 'enum',
    enum: TipoDocumentoCompra,
    default: TipoDocumentoCompra.FACTURA,
  })
  tipoDocumento: TipoDocumentoCompra;

  @Column({ type: 'datetime' })
  fechaEmision: Date;

  @Column({ type: 'datetime', default: () => 'CURRENT_TIMESTAMP' })
  fechaRegistro: Date;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  subtotal: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  impuesto: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  total: number;

  @Column({
    type: 'enum',
    enum: EstadoCompra,
    default: EstadoCompra.PENDIENTE,
  })
  estado: EstadoCompra;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

