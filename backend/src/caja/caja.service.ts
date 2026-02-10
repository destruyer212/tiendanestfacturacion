import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { AbrirCajaDto } from './dto/abrir-caja.dto';
import { CerrarCajaDto } from './dto/cerrar-caja.dto';
import { CajaApertura, EstadoCaja } from './entities/caja-apertura.entity';
import {
  CajaMovimiento,
  OrigenMovimientoCaja,
  TipoMovimientoCaja,
} from './entities/caja-movimiento.entity';

@Injectable()
export class CajaService {
  constructor(
    @InjectRepository(CajaApertura)
    private readonly cajaRepo: Repository<CajaApertura>,
    @InjectRepository(CajaMovimiento)
    private readonly movimientoRepo: Repository<CajaMovimiento>,
  ) {}

  async getAperturaActiva() {
    return this.cajaRepo.findOne({
      where: { estado: EstadoCaja.ABIERTA },
      order: { id: 'DESC' },
    });
  }

  async abrirCaja(dto: AbrirCajaDto, usuarioId?: number) {
    const activa = await this.getAperturaActiva();
    if (activa) {
      throw new BadRequestException('Ya existe una caja abierta');
    }

    const apertura = this.cajaRepo.create({
      montoInicial: dto.montoInicial,
      usuarioId: usuarioId ?? dto.usuarioId ?? null,
      observaciones: dto.observaciones ?? null,
      estado: EstadoCaja.ABIERTA,
    });

    return this.cajaRepo.save(apertura);
  }

  async cerrarCaja(dto: CerrarCajaDto, usuarioId?: number) {
    const activa = await this.getAperturaActiva();
    if (!activa) {
      throw new NotFoundException('No hay una caja abierta');
    }

    activa.montoFinal = dto.montoFinal;
    activa.observaciones = dto.observaciones ?? activa.observaciones;
    activa.fechaCierre = new Date();
    activa.estado = EstadoCaja.CERRADA;
    activa.usuarioId = usuarioId ?? activa.usuarioId;

    return this.cajaRepo.save(activa);
  }

  async getHistorial() {
    return this.cajaRepo.find({
      order: { fechaApertura: 'DESC' },
    });
  }

  async registrarMovimiento(data: {
    ventaId?: number | null;
    cajaAperturaId?: number | null;
    tipo: TipoMovimientoCaja;
    metodoPago: string;
    monto: number;
    referencia?: string | null;
    origen?: OrigenMovimientoCaja;
    usuarioId?: number | null;
    usuarioNombre?: string | null;
  }) {
    const activa = data.cajaAperturaId
      ? await this.cajaRepo.findOneBy({ id: data.cajaAperturaId })
      : await this.getAperturaActiva();

    const movimiento = this.movimientoRepo.create({
      ventaId: data.ventaId ?? null,
      cajaAperturaId: activa?.id ?? null,
      tipo: data.tipo,
      metodoPago: data.metodoPago,
      monto: data.monto,
      referencia: data.referencia ?? null,
      origen: data.origen ?? OrigenMovimientoCaja.VENTA,
      usuarioId: data.usuarioId ?? null,
      usuarioNombre: data.usuarioNombre ?? null,
    });
    return this.movimientoRepo.save(movimiento);
  }

  async getMovimientos(fechaInicio?: Date, fechaFin?: Date, cajaAperturaId?: number) {
    const where: any = {};
    if (cajaAperturaId) {
      where.cajaAperturaId = cajaAperturaId;
    }
    if (fechaInicio && fechaFin) {
      where.fecha = Between(fechaInicio, fechaFin);
    }
    return this.movimientoRepo.find({
      where,
      relations: ['venta', 'venta.cliente', 'venta.detalles', 'venta.detalles.producto', 'venta.pagos'],
      order: { fecha: 'DESC' },
    });
  }

  async getArqueo(cajaAperturaId?: number) {
    const apertura = cajaAperturaId
      ? await this.cajaRepo.findOneBy({ id: cajaAperturaId })
      : await this.getAperturaActiva();

    if (!apertura) {
      return null;
    }

    const movimientos = await this.movimientoRepo.find({
      where: { cajaAperturaId: apertura.id },
      relations: ['venta', 'venta.cliente'],
      order: { fecha: 'ASC' },
    });

    // Filtrar movimientos de ventas activas (excluir solo ventas anuladas)
    // Incluir movimientos sin venta asociada y ventas con estado ACTIVA o null (compatibilidad)
    const movimientosVentasActivas = movimientos.filter(
      (m) => !m.venta || m.venta.estado === 'ACTIVA' || m.venta.estado === null || m.venta.estado === undefined,
    );

    // Calcular totales solo con movimientos de ventas activas (para ingresos)
    // Los egresos siempre se cuentan (no están relacionados con ventas)
    const ingresosVentasActivas = movimientosVentasActivas.filter(
      (m) => m.tipo === TipoMovimientoCaja.INGRESO && m.origen === OrigenMovimientoCaja.VENTA,
    );

    const totalIngresos = movimientosVentasActivas
      .filter((m) => m.tipo === TipoMovimientoCaja.INGRESO)
      .reduce((sum, m) => sum + Number(m.monto), 0);

    const totalEgresos = movimientos
      .filter((m) => m.tipo === TipoMovimientoCaja.EGRESO)
      .reduce((sum, m) => sum + Number(m.monto), 0);

    const ventasEfectivo = ingresosVentasActivas
      .filter((m) => m.metodoPago === 'EFECTIVO')
      .reduce((sum, m) => sum + Number(m.monto), 0);

    const ventasTarjeta = ingresosVentasActivas
      .filter((m) => m.metodoPago === 'TARJETA')
      .reduce((sum, m) => sum + Number(m.monto), 0);

    // Considerar TRANSFERENCIA, YAPE y PLIN como ventas por transferencia
    const ventasTransferencia = ingresosVentasActivas
      .filter((m) => m.metodoPago === 'TRANSFERENCIA' || m.metodoPago === 'YAPE' || m.metodoPago === 'PLIN')
      .reduce((sum, m) => sum + Number(m.monto), 0);

    const saldoEsperado = Number(apertura.montoInicial) + totalIngresos - totalEgresos;

    return {
      apertura,
      movimientos,
      resumen: {
        montoInicial: Number(apertura.montoInicial),
        totalIngresos,
        totalEgresos,
        saldoEsperado,
        ventasEfectivo,
        ventasTarjeta,
        ventasTransferencia,
        // Total de ventas: sumar TODOS los ingresos por ventas (sin importar el método de pago)
        totalVentas: ingresosVentasActivas.reduce((sum, m) => sum + Number(m.monto), 0),
        totalCaja: saldoEsperado,
      },
    };
  }
}
