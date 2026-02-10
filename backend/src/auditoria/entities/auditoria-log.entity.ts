import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Usuario } from '../../usuarios/entities/usuario.entity';

export enum AccionAuditoria {
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
  LOGIN = 'LOGIN',
  LOGOUT = 'LOGOUT',
  VIEW = 'VIEW',
  EXPORT = 'EXPORT',
  IMPORT = 'IMPORT',
  APPROVE = 'APPROVE',
  REJECT = 'REJECT',
  OTHER = 'OTHER',
}

@Entity('auditoria_logs')
export class AuditoriaLog {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  usuarioId: number | null;

  @ManyToOne(() => Usuario, { nullable: true, onDelete: 'SET NULL', onUpdate: 'CASCADE' })
  @JoinColumn({ name: 'usuarioId' })
  usuario: Usuario | null;

  @Column({ length: 150, nullable: true })
  usuarioNombre: string | null;

  @Column({ length: 50, comment: 'Módulo donde ocurrió la acción' })
  modulo: string;

  @Column({
    type: 'enum',
    enum: AccionAuditoria,
    comment: 'Tipo de acción: CREATE, UPDATE, DELETE, LOGIN, LOGOUT, etc.',
  })
  accion: AccionAuditoria;

  @Column({ length: 50, nullable: true, comment: 'Tipo de entidad afectada' })
  entidad: string | null;

  @Column({ nullable: true, comment: 'ID de la entidad afectada' })
  entidadId: number | null;

  @Column({ type: 'text', nullable: true, comment: 'Descripción de la acción' })
  descripcion: string | null;

  @Column({ type: 'json', nullable: true, comment: 'Datos antes del cambio (para UPDATE)' })
  datosAnteriores: Record<string, any> | null;

  @Column({ type: 'json', nullable: true, comment: 'Datos después del cambio (para UPDATE)' })
  datosNuevos: Record<string, any> | null;

  @Column({ length: 45, nullable: true, comment: 'Dirección IP del usuario' })
  ipAddress: string | null;

  @Column({ type: 'text', nullable: true, comment: 'User agent del navegador' })
  userAgent: string | null;

  @Column({ default: true, comment: 'Si la acción fue exitosa' })
  exito: boolean;

  @Column({ type: 'text', nullable: true, comment: 'Mensaje de error si falló' })
  mensajeError: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
