import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum TipoMetodoPago {
  EFECTIVO = 'EFECTIVO',
  TARJETA = 'TARJETA',
  TRANSFERENCIA = 'TRANSFERENCIA',
  CHEQUE = 'CHEQUE',
  CREDITO = 'CREDITO',
  MONEDERO = 'MONEDERO',
  OTRO = 'OTRO',
}

@Entity('metodos_pago')
export class MetodoPago {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 50 })
  nombre: string;

  @Column({ length: 20, unique: true })
  codigo: string;

  @Column({
    type: 'enum',
    enum: TipoMetodoPago,
  })
  tipo: TipoMetodoPago;

  @Column({ default: true })
  activo: boolean;

  @Column({ default: false })
  requiereReferencia: boolean;

  @Column({ default: true })
  permiteCambio: boolean;

  @Column({ type: 'text', nullable: true })
  descripcion: string | null;

  @Column({ default: 0 })
  orden: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
