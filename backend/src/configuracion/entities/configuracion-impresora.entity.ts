import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum TipoImpresora {
  TERMICA = 'TERMICA',
  A4 = 'A4',
  ETIQUETA = 'ETIQUETA',
}

@Entity('configuracion_impresoras')
export class ConfiguracionImpresora {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 100 })
  nombre: string;

  @Column({
    type: 'enum',
    enum: TipoImpresora,
  })
  tipo: TipoImpresora;

  @Column({ default: true })
  activa: boolean;

  @Column({ length: 200, nullable: true })
  nombreImpresora: string | null;

  @Column({ default: 80, comment: 'Ancho en mm' })
  anchoPapel: number;

  @Column({ default: 200, comment: 'Alto en mm (para tickets)' })
  altoPapel: number;

  @Column({ default: 0 })
  margenSuperior: number;

  @Column({ default: 0 })
  margenInferior: number;

  @Column({ default: 0 })
  margenIzquierdo: number;

  @Column({ default: 0 })
  margenDerecho: number;

  @Column({ length: 50, default: 'Arial' })
  fuente: string;

  @Column({ default: 12 })
  tamanoFuente: number;

  @Column({ default: true })
  cortarAutomatico: boolean;

  @Column({ default: false })
  abrirCajon: boolean;

  @Column({ type: 'text', nullable: true, comment: 'Plantilla de impresión en HTML o texto' })
  plantilla: string | null;

  @Column({ type: 'json', nullable: true, comment: 'Configuración adicional en JSON' })
  configuracion: Record<string, any> | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
