import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('proveedores')
export class Proveedor {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 20, unique: true })
  ruc: string;

  @Column({ length: 150 })
  nombre: string;

  @Column({ length: 150, nullable: true })
  contacto: string | null;

  @Column({ length: 20, nullable: true })
  telefono: string | null;

  @Column({ length: 150, nullable: true })
  email: string | null;

  @Column({ length: 255, nullable: true })
  direccion: string | null;

  @Column({ default: true })
  activo: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

