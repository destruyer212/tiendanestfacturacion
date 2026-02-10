import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { MovimientoInventario, TipoMovimiento } from './entities/movimiento-inventario.entity';
import { CreateMovimientoDto } from './dto/create-movimiento.dto';
import { ProductosService } from '../productos/productos.service';

@Injectable()
export class KardexService {
  constructor(
    @InjectRepository(MovimientoInventario)
    private movimientoRepository: Repository<MovimientoInventario>,
    private productosService: ProductosService,
  ) {}

  async create(createMovimientoDto: CreateMovimientoDto): Promise<MovimientoInventario> {
    const producto = await this.productosService.findOne(createMovimientoDto.productoId);
    
    const stockAnterior = producto.stock;
    let stockNuevo = stockAnterior;

    if (createMovimientoDto.tipo === TipoMovimiento.ENTRADA) {
      stockNuevo = stockAnterior + createMovimientoDto.cantidad;
    } else if (createMovimientoDto.tipo === TipoMovimiento.SALIDA) {
      if (stockAnterior < createMovimientoDto.cantidad) {
        throw new Error('Stock insuficiente para realizar la salida');
      }
      stockNuevo = stockAnterior - createMovimientoDto.cantidad;
    } else if (createMovimientoDto.tipo === TipoMovimiento.AJUSTE) {
      stockNuevo = createMovimientoDto.cantidad;
    }

    const movimiento = this.movimientoRepository.create({
      ...createMovimientoDto,
      stockAnterior,
      stockNuevo,
    });

    await this.movimientoRepository.save(movimiento);

    // Actualizar stock del producto
    if (createMovimientoDto.tipo === TipoMovimiento.AJUSTE) {
      await this.productosService.updateStock(
        createMovimientoDto.productoId,
        stockNuevo,
        true, // Establecer directamente
      );
    } else {
      await this.productosService.updateStock(
        createMovimientoDto.productoId,
        stockNuevo - stockAnterior,
      );
    }

    return await this.findOne(movimiento.id);
  }

  async findAll(): Promise<MovimientoInventario[]> {
    return await this.movimientoRepository.find({
      relations: ['producto', 'producto.categoria'],
      order: { fecha: 'DESC' },
    });
  }

  async findByProducto(productoId: number): Promise<MovimientoInventario[]> {
    return await this.movimientoRepository.find({
      where: { productoId },
      relations: ['producto', 'producto.categoria'],
      order: { fecha: 'DESC' },
    });
  }

  async findByFechaRange(
    fechaInicio: Date,
    fechaFin: Date,
  ): Promise<MovimientoInventario[]> {
    return await this.movimientoRepository.find({
      where: {
        fecha: Between(fechaInicio, fechaFin),
      },
      relations: ['producto', 'producto.categoria'],
      order: { fecha: 'DESC' },
    });
  }

  async getResumenKardex(productoId?: number, fechaInicio?: Date, fechaFin?: Date) {
    let movimientos: MovimientoInventario[];

    if (productoId) {
      movimientos = await this.findByProducto(productoId);
    } else if (fechaInicio && fechaFin) {
      movimientos = await this.findByFechaRange(fechaInicio, fechaFin);
    } else {
      movimientos = await this.findAll();
    }

    const totalEntradas = movimientos
      .filter(m => m.tipo === TipoMovimiento.ENTRADA)
      .reduce((sum, m) => sum + m.cantidad, 0);

    const totalSalidas = movimientos
      .filter(m => m.tipo === TipoMovimiento.SALIDA)
      .reduce((sum, m) => sum + m.cantidad, 0);

    const totalAjustes = movimientos
      .filter(m => m.tipo === TipoMovimiento.AJUSTE)
      .length;

    const valorTotalEntradas = movimientos
      .filter(m => m.tipo === TipoMovimiento.ENTRADA && m.precioUnitario)
      .reduce((sum, m) => sum + (m.cantidad * Number(m.precioUnitario)), 0);

    const valorTotalSalidas = movimientos
      .filter(m => m.tipo === TipoMovimiento.SALIDA && m.precioUnitario)
      .reduce((sum, m) => sum + (m.cantidad * Number(m.precioUnitario)), 0);

    return {
      movimientos,
      resumen: {
        totalMovimientos: movimientos.length,
        totalEntradas,
        totalSalidas,
        totalAjustes,
        valorTotalEntradas: Number(valorTotalEntradas.toFixed(2)),
        valorTotalSalidas: Number(valorTotalSalidas.toFixed(2)),
        diferencia: Number((valorTotalEntradas - valorTotalSalidas).toFixed(2)),
      },
    };
  }

  async getKardexPorProducto(productoId: number) {
    const movimientos = await this.findByProducto(productoId);
    const producto = await this.productosService.findOne(productoId);

    // Calcular stock inicial (primer movimiento o stock actual si no hay movimientos)
    let stockInicial = producto.stock;
    if (movimientos.length > 0) {
      // El stock inicial sería el stock anterior del primer movimiento
      const primerMovimiento = movimientos[movimientos.length - 1];
      stockInicial = primerMovimiento.stockAnterior;
    }

    // Calcular saldo actual
    const entradas = movimientos
      .filter(m => m.tipo === TipoMovimiento.ENTRADA)
      .reduce((sum, m) => sum + m.cantidad, 0);

    const salidas = movimientos
      .filter(m => m.tipo === TipoMovimiento.SALIDA)
      .reduce((sum, m) => sum + m.cantidad, 0);

    const stockActual = stockInicial + entradas - salidas;

    return {
      producto,
      stockInicial,
      stockActual,
      movimientos,
      resumen: {
        totalEntradas: entradas,
        totalSalidas: salidas,
        diferencia: entradas - salidas,
      },
    };
  }

  async findOne(id: number): Promise<MovimientoInventario> {
    const movimiento = await this.movimientoRepository.findOne({
      where: { id },
      relations: ['producto', 'producto.categoria'],
    });
    if (!movimiento) {
      throw new NotFoundException(`Movimiento con ID ${id} no encontrado`);
    }
    return movimiento;
  }
}
