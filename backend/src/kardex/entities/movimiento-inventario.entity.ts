import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Producto } from '../../productos/entities/producto.entity';

export enum TipoMovimiento {
  ENTRADA = 'ENTRADA',
  SALIDA = 'SALIDA',
  AJUSTE = 'AJUSTE',
}

export enum MotivoMovimiento {
  COMPRA_INICIAL = 'COMPRA_INICIAL',
  COMPRA = 'COMPRA',
  VENTA = 'VENTA',
  DEVOLUCION = 'DEVOLUCION',
  AJUSTE_POS = 'AJUSTE_POS',
  AJUSTE_NEG = 'AJUSTE_NEG',
  MERMA = 'MERMA',
}

@Entity('movimientos_inventario')
export class MovimientoInventario {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  productoId: number;

  @ManyToOne(() => Producto, { onDelete: 'RESTRICT', onUpdate: 'CASCADE' })
  @JoinColumn({ name: 'productoId' })
  producto: Producto;

  @Column({
    type: 'enum',
    enum: TipoMovimiento,
  })
  tipo: TipoMovimiento;

  @Column({ type: 'int' })
  cantidad: number;

  @Column({ type: 'int' })
  stockAnterior: number;

  @Column({ type: 'int' })
  stockNuevo: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  precioUnitario: number;

  @Column({
    type: 'enum',
    enum: MotivoMovimiento,
    nullable: true,
  })
  motivo: MotivoMovimiento;

  @Column({ type: 'varchar', length: 100, nullable: true })
  referencia: string;

  @CreateDateColumn()
  fecha: Date;
}
