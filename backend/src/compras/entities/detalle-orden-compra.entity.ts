import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { OrdenCompra } from './orden-compra.entity';
import { Producto } from '../../productos/entities/producto.entity';

@Entity('detalles_orden_compra')
export class DetalleOrdenCompra {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  ordenId: number;

  @ManyToOne(() => OrdenCompra, (orden) => orden.detalles, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'ordenId' })
  orden: OrdenCompra;

  @Column()
  productoId: number;

  @ManyToOne(() => Producto)
  @JoinColumn({ name: 'productoId' })
  producto: Producto;

  @Column({ type: 'int' })
  cantidad: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  precioUnitario: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  subtotal: number;

  // Campos para conversión de unidades (paquetes)
  @Column({ type: 'int', nullable: true })
  cantidadPaquetes: number | null;

  @Column({ type: 'int', nullable: true })
  unidadesPorPaquete: number | null;
}

