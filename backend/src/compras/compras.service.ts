import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { OrdenCompra, EstadoOrdenCompra } from './entities/orden-compra.entity';
import { DetalleOrdenCompra } from './entities/detalle-orden-compra.entity';
import { Compra, EstadoCompra } from './entities/compra.entity';
import { PagoProveedor } from './entities/pago-proveedor.entity';
import { CreateOrdenCompraDto } from './dto/create-orden-compra.dto';
import { UpdateOrdenEstadoDto } from './dto/update-orden-estado.dto';
import { CreateCompraDto } from './dto/create-compra.dto';
import { CreatePagoProveedorDto } from './dto/create-pago-proveedor.dto';
import { KardexService } from '../kardex/kardex.service';
import { CreateMovimientoDto } from '../kardex/dto/create-movimiento.dto';
import {
  MotivoMovimiento,
  TipoMovimiento,
} from '../kardex/entities/movimiento-inventario.entity';
import { Producto } from '../productos/entities/producto.entity';

@Injectable()
export class ComprasService {
  constructor(
    @InjectRepository(OrdenCompra)
    private readonly ordenRepo: Repository<OrdenCompra>,
    @InjectRepository(DetalleOrdenCompra)
    private readonly detalleOrdenRepo: Repository<DetalleOrdenCompra>,
    @InjectRepository(Compra)
    private readonly compraRepo: Repository<Compra>,
    @InjectRepository(PagoProveedor)
    private readonly pagoRepo: Repository<PagoProveedor>,
    private readonly kardexService: KardexService,
    private readonly dataSource: DataSource,
  ) {}

  // ========== ÓRDENES DE COMPRA ==========

  async crearOrden(dto: CreateOrdenCompraDto): Promise<OrdenCompra> {
    if (!dto.detalles || dto.detalles.length === 0) {
      throw new BadRequestException('La orden debe tener al menos un detalle');
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      let subtotal = 0;
      const detalles: DetalleOrdenCompra[] = [];

      for (const d of dto.detalles) {
        // Validar que el producto exista
        const productoRepo = queryRunner.manager.getRepository(Producto);
        const producto = await productoRepo.findOne({ where: { id: d.productoId } });
        if (!producto) {
          throw new BadRequestException(`Producto con ID ${d.productoId} no encontrado`);
        }
        
        // Validar que el producto esté activo
        if (!producto.activo) {
          throw new BadRequestException(`El producto "${producto.nombre}" está inactivo y no puede ser agregado a una orden`);
        }

        // Validar consistencia: si hay paquetes, ambos campos deben estar presentes
        const tienePaquetes = d.cantidadPaquetes != null || d.unidadesPorPaquete != null;
        if (tienePaquetes && (!d.cantidadPaquetes || !d.unidadesPorPaquete)) {
          throw new BadRequestException(
            'Si se especifica cantidad de paquetes o unidades por paquete, ambos campos son requeridos',
          );
        }

        // Validar valores positivos
        if (d.cantidadPaquetes != null && d.cantidadPaquetes <= 0) {
          throw new BadRequestException('La cantidad de paquetes debe ser mayor a 0');
        }
        if (d.unidadesPorPaquete != null && d.unidadesPorPaquete <= 0) {
          throw new BadRequestException('Las unidades por paquete deben ser mayores a 0');
        }
        if (d.cantidad <= 0) {
          throw new BadRequestException('La cantidad debe ser mayor a 0');
        }
        if (d.precioUnitario <= 0) {
          throw new BadRequestException('El precio unitario debe ser mayor a 0');
        }

        // Si se especifican paquetes, calcular cantidad total en unidades
        let cantidadUnidades = d.cantidad;
        if (d.cantidadPaquetes && d.unidadesPorPaquete) {
          cantidadUnidades = d.cantidadPaquetes * d.unidadesPorPaquete;
          
          // Validar que la cantidad calculada no exceda límites razonables
          if (cantidadUnidades > 9999999) {
            throw new BadRequestException(
              'La cantidad total de unidades excede el límite permitido (9,999,999)',
            );
          }
          
          // Validar que la cantidad enviada coincida con la calculada (con tolerancia)
          const diferencia = Math.abs(cantidadUnidades - d.cantidad);
          if (diferencia > 0.01) {
            // Si hay diferencia significativa, usar la calculada
            console.warn(
              `Advertencia: Cantidad enviada (${d.cantidad}) no coincide con cálculo de paquetes (${cantidadUnidades}). Se usará la cantidad calculada.`,
            );
          }
        }

        const sub = cantidadUnidades * d.precioUnitario;
        
        // Validar que el subtotal sea válido
        if (!isFinite(sub) || isNaN(sub)) {
          throw new BadRequestException('Error en el cálculo del subtotal');
        }
        
        subtotal += sub;

        const detalle = this.detalleOrdenRepo.create({
          productoId: d.productoId,
          cantidad: cantidadUnidades, // Guardar unidades totales
          precioUnitario: d.precioUnitario,
          subtotal: sub,
          cantidadPaquetes: d.cantidadPaquetes ?? null,
          unidadesPorPaquete: d.unidadesPorPaquete ?? null,
        });
        detalles.push(detalle);
      }

      const impuesto = subtotal * 0.18; // Por ahora fijo; luego se puede parametrizar
      const total = subtotal + impuesto;

      const orden = this.ordenRepo.create({
        proveedorId: dto.proveedorId,
        observaciones: dto.observaciones ?? null,
        estado: dto.estado ?? EstadoOrdenCompra.BORRADOR,
        subtotal,
        impuesto,
        total,
        detalles,
      });

      const guardada = await queryRunner.manager.save(orden);
      await queryRunner.commitTransaction();

      return this.obtenerOrden(guardada.id);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  listarOrdenes() {
    return this.ordenRepo.find({
      relations: ['proveedor', 'detalles', 'detalles.producto'],
      order: { fecha: 'DESC' },
    });
  }

  async obtenerOrden(id: number) {
    const orden = await this.ordenRepo.findOne({
      where: { id },
      relations: ['proveedor', 'detalles', 'detalles.producto'],
    });
    if (!orden) {
      throw new NotFoundException(`Orden de compra ${id} no encontrada`);
    }
    return orden;
  }

  async actualizarEstadoOrden(id: number, dto: UpdateOrdenEstadoDto) {
    const orden = await this.obtenerOrden(id);

    // Reglas simples de transición de estado
    if (orden.estado === EstadoOrdenCompra.ANULADA) {
      throw new BadRequestException('No se puede cambiar una orden anulada');
    }

    if (orden.estado === EstadoOrdenCompra.RECIBIDA) {
      throw new BadRequestException('La orden ya fue recibida');
    }

    orden.estado = dto.estado;
    await this.ordenRepo.save(orden);
    return this.obtenerOrden(id);
  }

  // ========== COMPRAS (FACTURAS) ==========

  async registrarCompra(dto: CreateCompraDto): Promise<Compra> {
    const orden =
      dto.ordenId != null ? await this.ordenRepo.findOneBy({ id: dto.ordenId }) : null;

    if (dto.ordenId && !orden) {
      throw new NotFoundException(`Orden de compra ${dto.ordenId} no encontrada`);
    }

    if (orden && orden.estado !== EstadoOrdenCompra.APROBADA && orden.estado !== EstadoOrdenCompra.RECIBIDA) {
      throw new BadRequestException(
        `La orden debe estar APROBADA o RECIBIDA para registrar una compra (estado actual: ${orden.estado})`,
      );
    }

    const compra = this.compraRepo.create({
      proveedorId: dto.proveedorId,
      ordenId: dto.ordenId ?? null,
      numeroDocumento: dto.numeroDocumento,
      tipoDocumento: dto.tipoDocumento,
      fechaEmision: new Date(dto.fechaEmision),
      subtotal: dto.subtotal,
      impuesto: dto.impuesto,
      total: dto.total,
      estado: dto.estado ?? EstadoCompra.PENDIENTE,
    });

    const guardada = await this.compraRepo.save(compra);

    // Si la orden existe y aún no estaba marcada como RECIBIDA, la podemos marcar aquí
    if (orden && orden.estado !== EstadoOrdenCompra.RECIBIDA) {
      orden.estado = EstadoOrdenCompra.RECIBIDA;
      await this.ordenRepo.save(orden);
      // Actualizar inventario y kardex
      await this.registrarEntradaPorOrden(orden.id, guardada.id);
    }

    return this.obtenerCompra(guardada.id);
  }

  listarCompras() {
    return this.compraRepo.find({
      relations: ['proveedor', 'orden'],
      order: { fechaEmision: 'DESC' },
    });
  }

  async obtenerCompra(id: number) {
    const compra = await this.compraRepo.findOne({
      where: { id },
      relations: ['proveedor', 'orden'],
    });
    if (!compra) {
      throw new NotFoundException(`Compra ${id} no encontrada`);
    }
    return compra;
  }

  // ========== Pagos a proveedores ==========

  async registrarPago(dto: CreatePagoProveedorDto): Promise<PagoProveedor> {
    if (dto.compraId) {
      const compra = await this.compraRepo.findOneBy({ id: dto.compraId });
      if (!compra) {
        throw new NotFoundException(`Compra ${dto.compraId} no encontrada para el pago`);
      }
    }

    const pago = this.pagoRepo.create({
      proveedorId: dto.proveedorId,
      compraId: dto.compraId ?? null,
      monto: dto.monto,
      metodoPago: dto.metodoPago,
      referencia: dto.referencia ?? null,
      observaciones: dto.observaciones ?? null,
    });

    const guardado = await this.pagoRepo.save(pago);
    return this.obtenerPago(guardado.id);
  }

  obtenerPago(id: number) {
    return this.pagoRepo.findOne({
      where: { id },
      relations: ['proveedor', 'compra'],
    });
  }

  async estadoCuentaProveedor(proveedorId: number) {
    const compras = await this.compraRepo.find({
      where: { proveedorId },
      order: { fechaEmision: 'DESC' },
    });

    const pagos = await this.pagoRepo.find({
      where: { proveedorId },
      order: { fecha: 'DESC' },
    });

    const totalCompras = compras.reduce((acc, c) => acc + Number(c.total), 0);
    const totalPagos = pagos.reduce((acc, p) => acc + Number(p.monto), 0);
    const saldo = totalCompras - totalPagos;

    return {
      proveedorId,
      totalCompras,
      totalPagos,
      saldo,
      compras,
      pagos,
    };
  }

  // ========== Conexión con inventario y kardex ==========

  /**
   * Al recibir una orden (vía compra), crear movimientos ENTRADA en kardex
   * y actualizar stock de productos. Usa KardexService para centralizar la lógica.
   * Además, actualiza el último precio de compra (precioCompra) del producto.
   */
  private async registrarEntradaPorOrden(ordenId: number, compraId: number) {
    const orden = await this.ordenRepo.findOne({
      where: { id: ordenId },
      relations: ['detalles'],
    });
    if (!orden) {
      throw new NotFoundException(`Orden de compra ${ordenId} no encontrada`);
    }

    const productoRepo = this.dataSource.getRepository(Producto);

    for (const det of orden.detalles) {
      const costoUnitario = Number(det.precioUnitario);

      const movimiento: CreateMovimientoDto = {
        productoId: det.productoId,
        tipo: TipoMovimiento.ENTRADA,
        cantidad: det.cantidad,
        precioUnitario: costoUnitario,
        motivo: MotivoMovimiento.COMPRA,
        referencia: `COMPRA-${compraId}`,
      };

      await this.kardexService.create(movimiento);

      // Actualizar último precio de compra del producto con el costo de esta orden
      const producto = await productoRepo.findOne({ where: { id: det.productoId } });
      if (producto) {
        producto.precioCompra = costoUnitario;
        await productoRepo.save(producto);
      }
    }
  }
}
