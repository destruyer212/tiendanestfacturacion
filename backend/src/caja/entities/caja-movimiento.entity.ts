import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Venta } from '../../ventas/entities/venta.entity';
import { Usuario } from '../../usuarios/entities/usuario.entity';
import { CajaApertura } from './caja-apertura.entity';

export enum TipoMovimientoCaja {
  INGRESO = 'INGRESO',
  EGRESO = 'EGRESO',
}

export enum OrigenMovimientoCaja {
  VENTA = 'VENTA',
  ANULACION = 'ANULACION',
  APERTURA = 'APERTURA',
  CIERRE = 'CIERRE',
  AJUSTE = 'AJUSTE',
}

@Entity('caja_movimientos')
export class CajaMovimiento {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int', nullable: true })
  ventaId: number | null;

  @ManyToOne(() => Venta, { nullable: true, onDelete: 'SET NULL', onUpdate: 'CASCADE' })
  @JoinColumn({ name: 'ventaId' })
  venta: Venta | null;

  @Column({ type: 'int', nullable: true })
  cajaAperturaId: number | null;

  @ManyToOne(() => CajaApertura, { nullable: true, onDelete: 'SET NULL', onUpdate: 'CASCADE' })
  @JoinColumn({ name: 'cajaAperturaId' })
  cajaApertura: CajaApertura | null;

  @Column({ type: 'enum', enum: TipoMovimientoCaja })
  tipo: TipoMovimientoCaja;

  @Column({ type: 'varchar', length: 30 })
  metodoPago: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  monto: number;

  @Column({ type: 'varchar', length: 100, nullable: true })
  referencia: string | null;

  @Column({ type: 'enum', enum: OrigenMovimientoCaja, default: OrigenMovimientoCaja.VENTA })
  origen: OrigenMovimientoCaja;

  @Column({ type: 'int', nullable: true })
  usuarioId: number | null;

  @ManyToOne(() => Usuario, { nullable: true, onDelete: 'SET NULL', onUpdate: 'CASCADE' })
  @JoinColumn({ name: 'usuarioId' })
  usuario: Usuario | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  usuarioNombre: string | null;

  @CreateDateColumn()
  fecha: Date;
}
