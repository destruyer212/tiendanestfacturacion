import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Venta } from './entities/venta.entity';
import { DetalleVenta } from './entities/detalle-venta.entity';
import { PagoVenta } from './entities/pago-venta.entity';
import { CreateVentaDto } from './dto/create-venta.dto';
import { Producto } from '../productos/entities/producto.entity';
import {
  MotivoMovimiento,
  TipoMovimiento,
  MovimientoInventario,
} from '../kardex/entities/movimiento-inventario.entity';
import { ConfiguracionService } from '../configuracion/configuracion.service';
import { CajaService } from '../caja/caja.service';
import { TipoMovimientoCaja } from '../caja/entities/caja-movimiento.entity';
import { AuditoriaService } from '../auditoria/auditoria.service';
import { AccionAuditoria } from '../auditoria/entities/auditoria-log.entity';

@Injectable()
export class VentasService {
  constructor(
    @InjectRepository(Venta)
    private ventaRepository: Repository<Venta>,
    @InjectRepository(DetalleVenta)
    private detalleVentaRepository: Repository<DetalleVenta>,
    @InjectRepository(PagoVenta)
    private pagoVentaRepository: Repository<PagoVenta>,
    private configuracionService: ConfiguracionService,
    private cajaService: CajaService,
    private dataSource: DataSource,
    @Inject(forwardRef(() => AuditoriaService))
    private auditoriaService: AuditoriaService,
  ) {}

  async create(
    createVentaDto: CreateVentaDto,
    usuarioId?: number,
    usuarioNombre?: string,
  ): Promise<Venta> {
    const tipoComprobante = createVentaDto.tipoComprobante ?? 'BOLETA_SIMPLE';
    if ((tipoComprobante === 'BOLETA' || tipoComprobante === 'FACTURA') && !createVentaDto.clienteId) {
      throw new BadRequestException('Debe seleccionar un cliente para Boleta o Factura');
    }
    if (tipoComprobante === 'BOLETA_SIMPLE') {
      createVentaDto.clienteId = undefined;
    }
    const cajaActiva = await this.cajaService.getAperturaActiva();
    if (!cajaActiva) {
      throw new BadRequestException('No hay una caja abierta para registrar la venta');
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Generar número de factura
      const numeroFactura = await this.generarNumeroFactura();

      // Calcular totales
      let totalBruto = 0;
      const detalles: DetalleVenta[] = [];
      const movimientosKardex: MovimientoInventario[] = [];
      const productoRepo = queryRunner.manager.getRepository(Producto);

      for (const detalleDto of createVentaDto.detalles) {
        // Verificar producto y stock con lock
        const producto = await productoRepo.findOne({
          where: { id: detalleDto.productoId },
          lock: { mode: 'pessimistic_write' },
        });
        if (!producto) {
          throw new BadRequestException(`Producto ${detalleDto.productoId} no encontrado`);
        }

        if (producto.stock < detalleDto.cantidad) {
          throw new BadRequestException(
            `Stock insuficiente para el producto ${producto.nombre}. Stock disponible: ${producto.stock}`,
          );
        }

        const subtotalDetalle =
          detalleDto.cantidad * detalleDto.precioUnitario;
        totalBruto += subtotalDetalle;

        const detalle = this.detalleVentaRepository.create({
          productoId: detalleDto.productoId,
          cantidad: detalleDto.cantidad,
          precioUnitario: detalleDto.precioUnitario,
          subtotal: subtotalDetalle,
        });

        detalles.push(detalle);

        const stockAnterior = producto.stock;
        const stockNuevo = stockAnterior - detalleDto.cantidad;
        movimientosKardex.push(
          queryRunner.manager.getRepository(MovimientoInventario).create({
          productoId: detalleDto.productoId,
          tipo: TipoMovimiento.SALIDA,
          cantidad: detalleDto.cantidad,
          precioUnitario: detalleDto.precioUnitario,
          motivo: MotivoMovimiento.VENTA,
          referencia: '', // Se completa después de crear la venta
          stockAnterior,
          stockNuevo,
        }),
        );

        producto.stock = stockNuevo;
        await productoRepo.save(producto);
      }

      const impuestoConfig = await this.configuracionService.findImpuestoPorDefecto();
      const porcentaje = Number(impuestoConfig?.porcentaje ?? 18);
      const factor = 1 + porcentaje / 100;

      const subtotal = Number((totalBruto / factor).toFixed(2));
      const impuesto = Number((totalBruto - subtotal).toFixed(2));
      const total = Number(totalBruto.toFixed(2));

      // Validar pagos múltiples si se proporcionan
      if (createVentaDto.pagos && createVentaDto.pagos.length > 0) {
        const sumaPagos = createVentaDto.pagos.reduce((sum, pago) => sum + pago.monto, 0);
        const diferencia = Math.abs(sumaPagos - total);
        if (diferencia > 0.01) {
          throw new BadRequestException(
            `La suma de pagos (${sumaPagos.toFixed(2)}) no coincide con el total (${total.toFixed(2)}). Diferencia: ${diferencia.toFixed(2)}`,
          );
        }
      }

      // Crear venta
      const metodosPagoResumen =
        createVentaDto.pagos && createVentaDto.pagos.length > 0
          ? Array.from(new Set(createVentaDto.pagos.map((p) => p.metodoPago)))
              .sort()
              .join('+')
          : createVentaDto.metodoPago || 'EFECTIVO';

      const venta = this.ventaRepository.create({
        numeroFactura,
        tipoComprobante,
        subtotal,
        impuesto,
        total,
        metodoPago: metodosPagoResumen,
        observaciones: createVentaDto.observaciones,
        clienteId: createVentaDto.clienteId,
        estado: 'ACTIVA', // Asegurar que siempre sea ACTIVA
        detalles,
      });

      const ventaGuardada = await queryRunner.manager.save(venta);

      // Crear pagos múltiples si se proporcionan
      const referenciaAuto = `POS-${ventaGuardada.numeroFactura}-${new Date()
        .toISOString()
        .slice(11, 19)
        .replace(/:/g, '')}`;
      const movimientosCaja: Array<{
        ventaId: number;
        cajaAperturaId: number;
        tipo: TipoMovimientoCaja;
        metodoPago: string;
        monto: number;
        referencia: string;
        usuarioId?: number;
        usuarioNombre?: string;
      }> = [];

      if (createVentaDto.pagos && createVentaDto.pagos.length > 0) {
        const pagos = createVentaDto.pagos.map((pagoDto) =>
          this.pagoVentaRepository.create({
            ventaId: ventaGuardada.id,
            metodoPago: pagoDto.metodoPago,
            monto: pagoDto.monto,
            referencia: pagoDto.referencia && pagoDto.referencia.trim().length > 0
              ? pagoDto.referencia
              : referenciaAuto,
          }),
        );
        await queryRunner.manager.save(pagos);

        for (const pago of pagos) {
          movimientosCaja.push({
            ventaId: ventaGuardada.id,
            cajaAperturaId: cajaActiva.id,
            tipo: TipoMovimientoCaja.INGRESO,
            metodoPago: pago.metodoPago,
            monto: Number(pago.monto),
            referencia: `VENTA-${ventaGuardada.numeroFactura}`,
            usuarioId,
            usuarioNombre,
          });
        }
      } else {
        // Compatibilidad: crear un pago único si no se proporcionan pagos múltiples
        const pagoUnico = this.pagoVentaRepository.create({
          ventaId: ventaGuardada.id,
          metodoPago: createVentaDto.metodoPago || 'EFECTIVO',
          monto: total,
          referencia: referenciaAuto,
        });
        await queryRunner.manager.save(pagoUnico);

        movimientosCaja.push({
          ventaId: ventaGuardada.id,
          cajaAperturaId: cajaActiva.id,
          tipo: TipoMovimientoCaja.INGRESO,
          metodoPago: pagoUnico.metodoPago,
          monto: Number(pagoUnico.monto),
          referencia: `VENTA-${ventaGuardada.numeroFactura}`,
          usuarioId,
          usuarioNombre,
        });
      }

      // Registrar movimientos de kardex (salidas por venta) en la misma transacción
      for (const movimiento of movimientosKardex) {
        movimiento.referencia = `VENTA-${ventaGuardada.numeroFactura}`;
      }
      await queryRunner.manager.save(movimientosKardex);

      await queryRunner.commitTransaction();

      // Registrar movimientos de caja fuera de la transacción para evitar locks prolongados
      for (const mov of movimientosCaja) {
        try {
          await this.cajaService.registrarMovimiento(mov);
        } catch (error) {
          console.error('Error al registrar movimiento de caja:', error);
        }
      }

      return await this.findOne(ventaGuardada.id);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async findAll(): Promise<Venta[]> {
    return await this.ventaRepository.find({
      relations: ['cliente', 'detalles', 'detalles.producto', 'pagos'],
      order: { createdAt: 'DESC' },
    });
  }

  async findHistorial(filters: {
    fechaInicio?: string;
    fechaFin?: string;
    cliente?: string;
    tipoComprobante?: string;
    minTotal?: string;
    maxTotal?: string;
  }): Promise<Venta[]> {
    const qb = this.ventaRepository
      .createQueryBuilder('venta')
      .leftJoinAndSelect('venta.cliente', 'cliente')
      .leftJoinAndSelect('venta.pagos', 'pagos')
      .orderBy('venta.createdAt', 'DESC');

    if (filters.fechaInicio) {
      qb.andWhere('venta.createdAt >= :fechaInicio', { fechaInicio: `${filters.fechaInicio} 00:00:00` });
    }
    if (filters.fechaFin) {
      qb.andWhere('venta.createdAt <= :fechaFin', { fechaFin: `${filters.fechaFin} 23:59:59` });
    }
    if (filters.tipoComprobante && filters.tipoComprobante !== 'TODOS') {
      qb.andWhere('venta.tipoComprobante = :tipoComprobante', { tipoComprobante: filters.tipoComprobante });
    }
    if (filters.minTotal) {
      qb.andWhere('venta.total >= :minTotal', { minTotal: Number(filters.minTotal) });
    }
    if (filters.maxTotal) {
      qb.andWhere('venta.total <= :maxTotal', { maxTotal: Number(filters.maxTotal) });
    }
    if (filters.cliente) {
      const q = `%${filters.cliente.toLowerCase()}%`;
      qb.andWhere(
        `(LOWER(cliente.nombre) LIKE :q OR LOWER(cliente.apellido) LIKE :q OR LOWER(cliente.razonSocial) LIKE :q OR cliente.dni LIKE :qRaw OR cliente.ruc LIKE :qRaw)`,
        { q, qRaw: `%${filters.cliente}%` },
      );
    }

    return qb.getMany();
  }

  async findOne(id: number): Promise<Venta> {
    const venta = await this.ventaRepository.findOne({
      where: { id },
      relations: ['cliente', 'detalles', 'detalles.producto', 'pagos'],
    });
    if (!venta) {
      throw new NotFoundException(`Venta con ID ${id} no encontrada`);
    }
    return venta;
  }

  async findByNumeroFactura(numeroFactura: string): Promise<Venta> {
    const venta = await this.ventaRepository.findOne({
      where: { numeroFactura },
      relations: ['cliente', 'detalles', 'detalles.producto', 'pagos'],
    });
    if (!venta) {
      throw new NotFoundException(`Venta con factura ${numeroFactura} no encontrada`);
    }
    return venta;
  }

  async anularVenta(
    id: number,
    motivo?: string,
    usuarioId?: number,
    usuarioNombre?: string,
  ): Promise<Venta> {
    // Validar que el ID sea válido
    if (!id || id <= 0 || !Number.isInteger(id)) {
      throw new BadRequestException('ID de venta inválido');
    }

    // Obtener la venta con todas sus relaciones
    let venta: Venta;
    try {
      venta = await this.findOne(id);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw new NotFoundException(`Venta con ID ${id} no encontrada`);
      }
      throw new BadRequestException(`Error al buscar la venta: ${error.message}`);
    }

    // Validar que la venta no esté ya anulada
    if (venta.estado === 'ANULADA') {
      throw new BadRequestException(
        `La venta ${venta.numeroFactura} ya está anulada y no puede ser anulada nuevamente`,
      );
    }

    // Validar que la venta tenga detalles
    if (!venta.detalles || venta.detalles.length === 0) {
      throw new BadRequestException(
        `La venta ${venta.numeroFactura} no tiene detalles. No se puede anular una venta sin productos.`,
      );
    }

    // Validar motivo si se proporciona
    if (motivo && motivo.trim().length > 500) {
      throw new BadRequestException('El motivo de anulación no puede exceder 500 caracteres');
    }

    const queryRunner = this.dataSource.createQueryRunner();
    let connectionEstablished = false;

    try {
      await queryRunner.connect();
      connectionEstablished = true;
      await queryRunner.startTransaction();

      // Marcar venta como anulada
      venta.estado = 'ANULADA';
      if (motivo && motivo.trim()) {
        const motivoFormateado = motivo.trim();
        venta.observaciones = venta.observaciones
          ? `${venta.observaciones}\n[ANULADA ${new Date().toLocaleString('es-ES')}] ${motivoFormateado}`
          : `[ANULADA ${new Date().toLocaleString('es-ES')}] ${motivoFormateado}`;
      } else {
        venta.observaciones = venta.observaciones
          ? `${venta.observaciones}\n[ANULADA ${new Date().toLocaleString('es-ES')}]`
          : `[ANULADA ${new Date().toLocaleString('es-ES')}]`;
      }

      try {
        await queryRunner.manager.save(venta);
      } catch (error) {
        throw new BadRequestException(
          `Error al actualizar el estado de la venta: ${error.message}`,
        );
      }

      // Revertir stock: agregar productos de vuelta al inventario
      const productoRepo = queryRunner.manager.getRepository(Producto);
      const movimientoRepo = queryRunner.manager.getRepository(MovimientoInventario);
      const productosActualizados: Array<{ id: number; nombre: string; cantidad: number }> = [];

      for (let i = 0; i < venta.detalles.length; i++) {
        const detalle = venta.detalles[i];

        // Validar detalle
        if (!detalle || !detalle.productoId) {
          throw new BadRequestException(
            `Detalle ${i + 1} de la venta no tiene productoId válido`,
          );
        }

        if (!detalle.cantidad || detalle.cantidad <= 0) {
          throw new BadRequestException(
            `Detalle ${i + 1} de la venta tiene cantidad inválida: ${detalle.cantidad}`,
          );
        }

        // Buscar producto con lock para evitar condiciones de carrera
        let producto: Producto;
        try {
          producto = await productoRepo.findOne({
            where: { id: detalle.productoId },
            lock: { mode: 'pessimistic_write' },
          });
        } catch (error) {
          throw new BadRequestException(
            `Error al buscar producto ${detalle.productoId}: ${error.message}`,
          );
        }

        if (!producto) {
          throw new NotFoundException(
            `Producto con ID ${detalle.productoId} no encontrado. No se puede revertir el stock.`,
          );
        }

        // Validar que el producto no esté eliminado
        if (producto.activo === false) {
          console.warn(
            `⚠️ Producto ${producto.nombre} (ID: ${producto.id}) está inactivo, pero se procederá a revertir el stock`,
          );
        }

        // Calcular nuevo stock
        const stockAnterior = producto.stock || 0;
        const cantidadARevertir = Number(detalle.cantidad);

        if (!Number.isInteger(cantidadARevertir) || cantidadARevertir <= 0) {
          throw new BadRequestException(
            `Cantidad inválida en detalle: ${cantidadARevertir}. Debe ser un número entero positivo.`,
          );
        }

        const stockNuevo = stockAnterior + cantidadARevertir;

        // Validar que el nuevo stock no exceda límites razonables (opcional, pero recomendado)
        if (stockNuevo > 999999) {
          throw new BadRequestException(
            `El stock resultante (${stockNuevo}) para el producto ${producto.nombre} excede el límite máximo permitido`,
          );
        }

        // Validar precio unitario
        const precioUnitario = detalle.precioUnitario
          ? Number(detalle.precioUnitario)
          : null;
        if (precioUnitario !== null && (isNaN(precioUnitario) || precioUnitario < 0)) {
          console.warn(
            `⚠️ Precio unitario inválido para producto ${producto.nombre}: ${precioUnitario}`,
          );
        }

        // Crear movimiento de ENTRADA para revertir la venta
        let movimiento: MovimientoInventario;
        try {
          movimiento = movimientoRepo.create({
            productoId: detalle.productoId,
            tipo: TipoMovimiento.ENTRADA,
            cantidad: cantidadARevertir,
            precioUnitario: precioUnitario,
            motivo: MotivoMovimiento.DEVOLUCION,
            referencia: `ANULACION-VENTA-${venta.id}-${venta.numeroFactura}`,
            stockAnterior,
            stockNuevo,
          });

          await movimientoRepo.save(movimiento);
        } catch (error) {
          throw new BadRequestException(
            `Error al crear movimiento de inventario para producto ${producto.nombre}: ${error.message}`,
          );
        }

        // Actualizar stock del producto
        try {
          producto.stock = stockNuevo;
          await productoRepo.save(producto);

          productosActualizados.push({
            id: producto.id,
            nombre: producto.nombre,
            cantidad: cantidadARevertir,
          });
        } catch (error) {
          throw new BadRequestException(
            `Error al actualizar stock del producto ${producto.nombre} (ID: ${producto.id}): ${error.message}`,
          );
        }
      }

      // Confirmar transacción
      await queryRunner.commitTransaction();

      // Registrar en auditoría (no crítico si falla)
      try {
        await this.auditoriaService.registrar(
          'ventas',
          AccionAuditoria.UPDATE,
          usuarioId,
          usuarioNombre,
          'Venta',
          venta.id,
          `Venta ${venta.numeroFactura} anulada${motivo ? `: ${motivo}` : ''}. Productos revertidos: ${productosActualizados.length}`,
          { estado: 'ACTIVA' },
          { estado: 'ANULADA', motivo },
          null,
          null,
          true,
        );
      } catch (error) {
        // No fallar la anulación si la auditoría falla, solo loguear
        console.error(
          `⚠️ Error al registrar en auditoría (no crítico): ${error.message}`,
        );
      }

      // Obtener la venta actualizada
      try {
        const ventaActualizada = await this.findOne(id);
        console.log(
          `✅ Venta ${venta.numeroFactura} anulada exitosamente. ${productosActualizados.length} producto(s) revertido(s) al inventario.`,
        );
        return ventaActualizada;
      } catch (error) {
        // Si no se puede obtener la venta actualizada, devolver la que tenemos en memoria
        console.warn(
          `⚠️ No se pudo obtener la venta actualizada, pero la anulación fue exitosa: ${error.message}`,
        );
        return venta;
      }
    } catch (error) {
      // Rollback de la transacción si hay error
      if (connectionEstablished && queryRunner.isTransactionActive) {
        try {
          await queryRunner.rollbackTransaction();
        } catch (rollbackError) {
          console.error(
            `❌ Error crítico al hacer rollback de la transacción: ${rollbackError.message}`,
          );
        }
      }

      // Re-lanzar el error con contexto adicional
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }

      throw new BadRequestException(
        `Error al anular la venta: ${error.message || 'Error desconocido'}`,
      );
    } finally {
      // Liberar la conexión
      if (connectionEstablished) {
        try {
          await queryRunner.release();
        } catch (releaseError) {
          console.error(
            `⚠️ Error al liberar la conexión (no crítico): ${releaseError.message}`,
          );
        }
      }
    }
  }

  private async generarNumeroFactura(): Promise<string> {
    const fecha = new Date();
    const año = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');

    const ultimaVenta = await this.ventaRepository.findOne({
      where: {},
      order: { id: 'DESC' },
    });

    const numero = ultimaVenta ? ultimaVenta.id + 1 : 1;
    return `FAC-${año}${mes}${dia}-${String(numero).padStart(6, '0')}`;
  }
}
