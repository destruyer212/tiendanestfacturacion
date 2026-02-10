import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Usuario } from '../../usuarios/entities/usuario.entity';

export enum EstadoCaja {
  ABIERTA = 'ABIERTA',
  CERRADA = 'CERRADA',
}

@Entity('caja_aperturas')
export class CajaApertura {
  @PrimaryGeneratedColumn()
  id: number;

  @CreateDateColumn()
  fechaApertura: Date;

  @Column({ type: 'datetime', nullable: true })
  fechaCierre: Date | null;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  montoInicial: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  montoFinal: number | null;

  @Column({ type: 'enum', enum: EstadoCaja, default: EstadoCaja.ABIERTA })
  estado: EstadoCaja;

  @Column({ type: 'int', nullable: true })
  usuarioId: number | null;

  @ManyToOne(() => Usuario, { nullable: true, onDelete: 'SET NULL', onUpdate: 'CASCADE' })
  @JoinColumn({ name: 'usuarioId' })
  usuario: Usuario | null;

  @Column({ type: 'text', nullable: true })
  observaciones: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
