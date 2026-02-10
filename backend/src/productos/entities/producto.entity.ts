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
import { Categoria } from '../../categorias/entities/categoria.entity';
import { DetalleVenta } from '../../ventas/entities/detalle-venta.entity';

@Entity('productos')
export class Producto {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 100 })
  nombre: string;

  @Column({ type: 'text', nullable: true })
  descripcion: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  precio: number;

  // Último precio de compra (costo). Puede ser null si aún no se ha registrado ninguna compra.
  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  precioCompra: number | null;

  @Column({ type: 'int', default: 0 })
  stock: number;

  @Column({ length: 50, nullable: true })
  codigo: string;

  @Column({ length: 20, nullable: true, unique: true })
  codigoBarras: string;

  @Column({ default: true })
  activo: boolean;

  @Column({ nullable: true })
  categoriaId: number;

  @ManyToOne(() => Categoria, (categoria) => categoria.productos)
  @JoinColumn({ name: 'categoriaId' })
  categoria: Categoria;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => DetalleVenta, (detalle) => detalle.producto)
  detallesVenta: DetalleVenta[];
}
