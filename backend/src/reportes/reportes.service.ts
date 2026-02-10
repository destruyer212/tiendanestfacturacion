import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, Between } from 'typeorm';
import { Venta } from '../ventas/entities/venta.entity';
import { DetalleVenta } from '../ventas/entities/detalle-venta.entity';
import { Producto } from '../productos/entities/producto.entity';
import { Cliente } from '../clientes/entities/cliente.entity';

@Injectable()
export class ReportesService {
  constructor(
    @InjectRepository(Venta)
    private ventaRepository: Repository<Venta>,
    @InjectRepository(DetalleVenta)
    private detalleVentaRepository: Repository<DetalleVenta>,
    @InjectRepository(Producto)
    private productoRepository: Repository<Producto>,
    @InjectRepository(Cliente)
    private clienteRepository: Repository<Cliente>,
    private dataSource: DataSource,
  ) {}

  // ========== REPORTES DE VENTAS ==========

  async reporteDiario(fecha: string) {
    const fechaInicio = new Date(fecha);
    fechaInicio.setHours(0, 0, 0, 0);
    const fechaFin = new Date(fecha);
    fechaFin.setHours(23, 59, 59, 999);

    // Incluir ventas ACTIVAS o sin estado (para compatibilidad con ventas antiguas)
    const ventas = await this.ventaRepository
      .createQueryBuilder('venta')
      .leftJoinAndSelect('venta.cliente', 'cliente')
      .leftJoinAndSelect('venta.detalles', 'detalles')
      .leftJoinAndSelect('detalles.producto', 'producto')
      .where('venta.createdAt BETWEEN :inicio AND :fin', { inicio: fechaInicio, fin: fechaFin })
      .andWhere('(venta.estado IS NULL OR venta.estado = :estado)', { estado: 'ACTIVA' })
      .getMany();

    return this.calcularResumenVentas(ventas);
  }

  async reportePorPeriodo(fechaInicio: string, fechaFin: string) {
    console.log(`[ReportesService] reportePorPeriodo - Fechas recibidas:`);
    console.log(`  - fechaInicio (string): ${fechaInicio}`);
    console.log(`  - fechaFin (string): ${fechaFin}`);
    
    // Parsear fechas correctamente para evitar problemas de zona horaria
    // Dividir la fecha en partes y crear Date en zona horaria LOCAL
    const [anioInicio, mesInicio, diaInicio] = fechaInicio.split('-').map(Number);
    const [anioFin, mesFin, diaFin] = fechaFin.split('-').map(Number);
    
    // Crear fechas en zona horaria LOCAL (mes es 0-indexed en JavaScript)
    // IMPORTANTE: Usar hora local para que coincida con cómo se almacenan las fechas en la BD
    const inicio = new Date(anioInicio, mesInicio - 1, diaInicio, 0, 0, 0, 0);
    const fin = new Date(anioFin, mesFin - 1, diaFin, 23, 59, 59, 999);
    
    console.log(`  - inicio (Date local): ${inicio.toISOString()} (${inicio.toLocaleString()})`);
    console.log(`  - fin (Date local): ${fin.toISOString()} (${fin.toLocaleString()})`);
    console.log(`  - inicio getTime: ${inicio.getTime()}`);
    console.log(`  - fin getTime: ${fin.getTime()}`);

    // Para el DETALLE: traer TODAS las ventas (activas y anuladas) para mostrarlas en la tabla
    // Para el RESUMEN: solo contar las activas
    const todasLasVentas = await this.ventaRepository
      .createQueryBuilder('venta')
      .leftJoinAndSelect('venta.cliente', 'cliente')
      .leftJoinAndSelect('venta.detalles', 'detalles')
      .leftJoinAndSelect('detalles.producto', 'producto')
      .where('venta.createdAt >= :inicio', { inicio })
      .andWhere('venta.createdAt <= :fin', { fin })
      .orderBy('venta.createdAt', 'DESC')
      .getMany();
    
    // Log para verificar qué ventas se encontraron
    if (todasLasVentas.length > 0) {
      console.log(`  - Ventas encontradas (primeras 5):`);
      todasLasVentas.slice(0, 5).forEach((v, idx) => {
        const fechaVenta = new Date(v.createdAt);
        console.log(`    ${idx + 1}. Venta ${v.id} (${v.numeroFactura}): ${fechaVenta.toLocaleString()} (${fechaVenta.toISOString()})`);
      });
      if (todasLasVentas.length > 5) {
        const ultima = todasLasVentas[todasLasVentas.length - 1];
        const fechaUltima = new Date(ultima.createdAt);
        console.log(`    ... y ${todasLasVentas.length - 5} más. Última: ${ultima.numeroFactura} (${fechaUltima.toLocaleString()})`);
      }
    }
    
    // Filtrar solo ventas activas para el resumen y gráficos
    const ventasActivas = todasLasVentas.filter(
      (v) => v.estado === 'ACTIVA' || v.estado === null || v.estado === undefined,
    );
    
    // Calcular total de ingresos manualmente para verificar
    const totalIngresosCalculado = ventasActivas.reduce((acc, v) => {
      const total = parseFloat(v.total?.toString() || '0');
      console.log(`  - Venta ${v.id} (${v.numeroFactura}): estado=${v.estado}, total=${total}`);
      return acc + total;
    }, 0);
    
    // Verificar fechas de las ventas encontradas
    if (todasLasVentas.length > 0) {
      const primeraVenta = todasLasVentas[todasLasVentas.length - 1];
      const ultimaVenta = todasLasVentas[0];
      console.log(`  - Primera venta encontrada: ${primeraVenta.numeroFactura} (${primeraVenta.createdAt.toISOString()})`);
      console.log(`  - Última venta encontrada: ${ultimaVenta.numeroFactura} (${ultimaVenta.createdAt.toISOString()})`);
    }
    
    console.log(`[ReportesService] reportePorPeriodo:`);
    console.log(`  - Total ventas encontradas: ${todasLasVentas.length}`);
    console.log(`  - Ventas activas: ${ventasActivas.length}`);
    console.log(`  - Ventas anuladas: ${todasLasVentas.filter(v => v.estado === 'ANULADA').length}`);
    console.log(`  - Total ingresos calculado: S/ ${totalIngresosCalculado.toFixed(2)}`);

    return {
      resumen: this.calcularResumenVentas(ventasActivas), // Resumen solo con activas
      ventasPorDia: this.agruparVentasPorDia(ventasActivas), // Gráfico solo con activas
      ventas: todasLasVentas, // Detalle con TODAS (activas y anuladas)
    };
  }

  async ventasPorProducto(fechaInicio: string, fechaFin: string) {
    const inicio = new Date(fechaInicio);
    inicio.setHours(0, 0, 0, 0);
    const fin = new Date(fechaFin);
    fin.setHours(23, 59, 59, 999);

    const detalles = await this.detalleVentaRepository
      .createQueryBuilder('detalle')
      .innerJoin('detalle.venta', 'venta')
      .innerJoin('detalle.producto', 'producto')
      .where('venta.createdAt BETWEEN :inicio AND :fin', { inicio, fin })
      .andWhere('(venta.estado IS NULL OR venta.estado = :estado)', { estado: 'ACTIVA' })
      .select([
        'producto.id',
        'producto.nombre',
        'producto.codigo',
        'SUM(detalle.cantidad) as totalCantidad',
        'SUM(detalle.subtotal) as totalVentas',
        'COUNT(DISTINCT venta.id) as totalVentas',
      ])
      .groupBy('producto.id')
      .orderBy('totalVentas', 'DESC')
      .getRawMany();

    return detalles;
  }

  async ventasPorCategoria(fechaInicio: string, fechaFin: string) {
    const inicio = new Date(fechaInicio);
    inicio.setHours(0, 0, 0, 0);
    const fin = new Date(fechaFin);
    fin.setHours(23, 59, 59, 999);

    const detalles = await this.detalleVentaRepository
      .createQueryBuilder('detalle')
      .innerJoin('detalle.venta', 'venta')
      .innerJoin('detalle.producto', 'producto')
      .innerJoin('producto.categoria', 'categoria')
      .where('venta.createdAt BETWEEN :inicio AND :fin', { inicio, fin })
      .andWhere('(venta.estado IS NULL OR venta.estado = :estado)', { estado: 'ACTIVA' })
      .select([
        'categoria.id',
        'categoria.nombre',
        'SUM(detalle.cantidad) as totalCantidad',
        'SUM(detalle.subtotal) as totalVentas',
        'COUNT(DISTINCT venta.id) as totalVentas',
      ])
      .groupBy('categoria.id')
      .orderBy('totalVentas', 'DESC')
      .getRawMany();

    return detalles;
  }

  async ventasPorCliente(fechaInicio: string, fechaFin: string) {
    const inicio = new Date(fechaInicio);
    inicio.setHours(0, 0, 0, 0);
    const fin = new Date(fechaFin);
    fin.setHours(23, 59, 59, 999);

    const ventas = await this.ventaRepository
      .createQueryBuilder('venta')
      .innerJoin('venta.cliente', 'cliente')
      .where('venta.createdAt BETWEEN :inicio AND :fin', { inicio, fin })
      .andWhere('(venta.estado IS NULL OR venta.estado = :estado)', { estado: 'ACTIVA' })
      .andWhere('venta.clienteId IS NOT NULL')
      .select([
        'cliente.id',
        'cliente.nombre',
        'cliente.apellido',
        'cliente.email',
        'COUNT(venta.id) as totalCompras',
        'SUM(venta.total) as totalGastado',
        'AVG(venta.total) as ticketPromedio',
      ])
      .groupBy('cliente.id')
      .orderBy('totalGastado', 'DESC')
      .getRawMany();

    return ventas;
  }

  // ========== REPORTES DE INVENTARIO ==========

  async productosMasVendidos(limite: number = 10, fechaInicio?: string, fechaFin?: string) {
    let query = this.detalleVentaRepository
      .createQueryBuilder('detalle')
      .innerJoin('detalle.producto', 'producto')
      .select([
        'producto.id',
        'producto.nombre',
        'producto.codigo',
        'producto.precio',
        'SUM(detalle.cantidad) as totalVendido',
        'SUM(detalle.subtotal) as totalIngresos',
      ])
      .groupBy('producto.id')
      .orderBy('totalVendido', 'DESC')
      .limit(limite);

    if (fechaInicio && fechaFin) {
      const inicio = new Date(fechaInicio);
      inicio.setHours(0, 0, 0, 0);
      const fin = new Date(fechaFin);
      fin.setHours(23, 59, 59, 999);
      query = query
        .innerJoin('detalle.venta', 'venta')
        .where('venta.createdAt BETWEEN :inicio AND :fin', { inicio, fin })
      .andWhere('(venta.estado IS NULL OR venta.estado = :estado)', { estado: 'ACTIVA' });
    }

    return query.getRawMany();
  }

  /**
   * Rotación de inventario por producto:
   * totalVendido / stockActual (estimado)
   */
  async rotacionInventario(fechaInicio: string, fechaFin: string) {
    const inicio = new Date(fechaInicio);
    inicio.setHours(0, 0, 0, 0);
    const fin = new Date(fechaFin);
    fin.setHours(23, 59, 59, 999);

    // Ventas agregadas por producto en el periodo
    const agregados = await this.detalleVentaRepository
      .createQueryBuilder('detalle')
      .innerJoin('detalle.venta', 'venta')
      .innerJoin('detalle.producto', 'producto')
      .where('venta.createdAt BETWEEN :inicio AND :fin', { inicio, fin })
      .andWhere('(venta.estado IS NULL OR venta.estado = :estado)', { estado: 'ACTIVA' })
      .select([
        'producto.id as productoId',
        'producto.nombre as nombre',
        'producto.codigo as codigo',
        'SUM(detalle.cantidad) as totalVendido',
        'SUM(detalle.subtotal) as totalIngresos',
      ])
      .groupBy('producto.id')
      .getRawMany<{
        productoId: number;
        nombre: string;
        codigo: string | null;
        totalVendido: string;
        totalIngresos: string;
      }>();

    if (agregados.length === 0) {
      return [];
    }

    // Cargar stocks actuales para calcular rotación aproximada
    const ids = agregados.map((a) => a.productoId);
    const productos = await this.productoRepository.findByIds(ids);
    const mapaProducto = new Map<number, Producto>();
    for (const p of productos) {
      mapaProducto.set(p.id, p);
    }

    const resultado = agregados.map((row) => {
      const prod = mapaProducto.get(row.productoId);
      const stock = prod?.stock ?? 0;
      const totalVendido = parseFloat(row.totalVendido ?? '0');
      const totalIngresos = parseFloat(row.totalIngresos ?? '0');

      const rotacion = stock > 0 ? totalVendido / stock : null;

      return {
        productoId: row.productoId,
        nombre: row.nombre,
        codigo: row.codigo,
        stockActual: stock,
        totalVendido,
        totalIngresos,
        rotacion, // veces que gira el stock en el periodo
      };
    });

    // Ordenar por rotación descendente (productos que más rotan primero)
    resultado.sort((a, b) => {
      const ra = a.rotacion ?? 0;
      const rb = b.rotacion ?? 0;
      return rb - ra;
    });

    return resultado;
  }

  /**
   * Análisis ABC de inventario según participación en ventas (ingresos).
   * A: ~80% de ventas, B: siguiente ~15%, C: resto.
   */
  async analisisABCInventario(fechaInicio: string, fechaFin: string) {
    const inicio = new Date(fechaInicio);
    inicio.setHours(0, 0, 0, 0);
    const fin = new Date(fechaFin);
    fin.setHours(23, 59, 59, 999);

    const filas = await this.detalleVentaRepository
      .createQueryBuilder('detalle')
      .innerJoin('detalle.venta', 'venta')
      .innerJoin('detalle.producto', 'producto')
      .where('venta.createdAt BETWEEN :inicio AND :fin', { inicio, fin })
      .andWhere('(venta.estado IS NULL OR venta.estado = :estado)', { estado: 'ACTIVA' })
      .select([
        'producto.id as productoId',
        'producto.nombre as nombre',
        'producto.codigo as codigo',
        'SUM(detalle.cantidad) as totalVendido',
        'SUM(detalle.subtotal) as totalIngresos',
      ])
      .groupBy('producto.id')
      .orderBy('totalIngresos', 'DESC')
      .getRawMany<{
        productoId: number;
        nombre: string;
        codigo: string | null;
        totalVendido: string;
        totalIngresos: string;
      }>();

    if (filas.length === 0) {
      return [];
    }

    const totalGeneral = filas.reduce(
      (acc, f) => acc + parseFloat(f.totalIngresos ?? '0'),
      0,
    );

    let acumulado = 0;

    const resultado = filas.map((f) => {
      const totalIngresos = parseFloat(f.totalIngresos ?? '0');
      const participacion =
        totalGeneral > 0 ? (totalIngresos / totalGeneral) * 100 : 0;

      acumulado += participacion;

      let categoria: 'A' | 'B' | 'C';
      if (acumulado <= 80) {
        categoria = 'A';
      } else if (acumulado <= 95) {
        categoria = 'B';
      } else {
        categoria = 'C';
      }

      return {
        productoId: f.productoId,
        nombre: f.nombre,
        codigo: f.codigo,
        totalVendido: parseFloat(f.totalVendido ?? '0'),
        totalIngresos,
        participacion: parseFloat(participacion.toFixed(2)),
        participacionAcumulada: parseFloat(acumulado.toFixed(2)),
        categoria,
      };
    });

    return {
      totalGeneral,
      items: resultado,
    };
  }

  async productosMenosVendidos(limite: number = 10, fechaInicio?: string, fechaFin?: string) {
    let query = this.detalleVentaRepository
      .createQueryBuilder('detalle')
      .innerJoin('detalle.producto', 'producto')
      .select([
        'producto.id',
        'producto.nombre',
        'producto.codigo',
        'SUM(detalle.cantidad) as totalVendido',
        'SUM(detalle.subtotal) as totalIngresos',
      ])
      .groupBy('producto.id')
      .orderBy('totalVendido', 'ASC')
      .limit(limite);

    if (fechaInicio && fechaFin) {
      const inicio = new Date(fechaInicio);
      inicio.setHours(0, 0, 0, 0);
      const fin = new Date(fechaFin);
      fin.setHours(23, 59, 59, 999);
      query = query
        .innerJoin('detalle.venta', 'venta')
        .where('venta.createdAt BETWEEN :inicio AND :fin', { inicio, fin })
      .andWhere('(venta.estado IS NULL OR venta.estado = :estado)', { estado: 'ACTIVA' });
    }

    return query.getRawMany();
  }

  async valorizacionInventario() {
    const productos = await this.productoRepository.find({
      relations: ['categoria'],
    });

    const valorizacion = productos.reduce(
      (acc, producto) => {
        // Usar precioCompra si existe; si no, estimar como 70% del precio de venta (comportamiento anterior)
        const tienePrecioCompra =
          (producto as any).precioCompra !== undefined &&
          (producto as any).precioCompra !== null;

        const costoBase = tienePrecioCompra
          ? parseFloat((producto as any).precioCompra.toString())
          : parseFloat(producto.precio.toString()) * 0.7; // Estimación: 70% del precio de venta

        const valor = producto.stock * costoBase;
        acc.total += valor;
        acc.productos.push({
          id: producto.id,
          nombre: producto.nombre,
          codigo: producto.codigo,
          stock: producto.stock,
          precioEstimado: costoBase,
          valor: valor,
          categoria: producto.categoria?.nombre || 'Sin categoría',
        });
        return acc;
      },
      { total: 0, productos: [] },
    );

    return valorizacion;
  }

  // ========== REPORTES FINANCIEROS ==========

  async estadoResultados(fechaInicio: string, fechaFin: string) {
    const inicio = new Date(fechaInicio);
    inicio.setHours(0, 0, 0, 0);
    const fin = new Date(fechaFin);
    fin.setHours(23, 59, 59, 999);

    const ventas = await this.ventaRepository.find({
      where: {
        createdAt: Between(inicio, fin),
      },
      relations: ['detalles', 'detalles.producto'],
    });

    let ingresos = 0;
    let costos = 0;

    for (const venta of ventas) {
      ingresos += parseFloat(venta.total.toString());
      for (const detalle of venta.detalles) {
        const producto = detalle.producto;
        if (producto && producto.precio) {
          // Estimar costo como 70% del precio de venta (en un sistema real, debería haber precioCompra)
          const precioEstimado = parseFloat(producto.precio.toString()) * 0.7;
          costos += detalle.cantidad * precioEstimado;
        }
      }
    }

    const utilidadBruta = ingresos - costos;
    const margenGanancia = ingresos > 0 ? (utilidadBruta / ingresos) * 100 : 0;

    return {
      ingresos,
      costos,
      utilidadBruta,
      margenGanancia: parseFloat(margenGanancia.toFixed(2)),
      fechaInicio,
      fechaFin,
    };
  }

  async flujoCaja(fechaInicio: string, fechaFin: string) {
    const inicio = new Date(fechaInicio);
    inicio.setHours(0, 0, 0, 0);
    const fin = new Date(fechaFin);
    fin.setHours(23, 59, 59, 999);

    // Incluir ventas ACTIVAS o sin estado (para compatibilidad)
    const ventas = await this.ventaRepository
      .createQueryBuilder('venta')
      .where('venta.createdAt BETWEEN :inicio AND :fin', { inicio, fin })
      .andWhere('(venta.estado IS NULL OR venta.estado = :estado)', { estado: 'ACTIVA' })
      .getMany();

    const ingresos = ventas.reduce((acc, venta) => {
      const metodo = venta.metodoPago || 'EFECTIVO';
      if (!acc[metodo]) {
        acc[metodo] = 0;
      }
      acc[metodo] += parseFloat(venta.total.toString());
      return acc;
    }, {} as Record<string, number>);

    return {
      ingresos,
      totalIngresos: ventas.reduce((acc, v) => acc + parseFloat(v.total.toString()), 0),
      fechaInicio,
      fechaFin,
    };
  }

  // ========== REPORTES DE CLIENTES ==========

  async clientesMasFrecuentes(limite: number = 10) {
    const clientes = await this.ventaRepository
      .createQueryBuilder('venta')
      .innerJoin('venta.cliente', 'cliente')
      .where('venta.clienteId IS NOT NULL')
      .andWhere('(venta.estado IS NULL OR venta.estado = :estado)', { estado: 'ACTIVA' })
      .select([
        'cliente.id',
        'cliente.nombre',
        'cliente.apellido',
        'cliente.email',
        'cliente.telefono',
        'COUNT(venta.id) as totalCompras',
        'SUM(venta.total) as totalGastado',
        'AVG(venta.total) as ticketPromedio',
        'MAX(venta.createdAt) as ultimaCompra',
      ])
      .groupBy('cliente.id')
      .orderBy('totalCompras', 'DESC')
      .limit(limite)
      .getRawMany();

    return clientes;
  }

  async clientesVIP(limite: number = 10) {
    const clientes = await this.ventaRepository
      .createQueryBuilder('venta')
      .innerJoin('venta.cliente', 'cliente')
      .where('venta.clienteId IS NOT NULL')
      .andWhere('(venta.estado IS NULL OR venta.estado = :estado)', { estado: 'ACTIVA' })
      .select([
        'cliente.id',
        'cliente.nombre',
        'cliente.apellido',
        'cliente.email',
        'SUM(venta.total) as totalGastado',
        'AVG(venta.total) as ticketPromedio',
        'COUNT(venta.id) as totalCompras',
      ])
      .groupBy('cliente.id')
      .having('SUM(venta.total) > :minimo', { minimo: 1000 })
      .orderBy('totalGastado', 'DESC')
      .limit(limite)
      .getRawMany();

    return clientes;
  }

  async historialCliente(clienteId: number) {
    // Incluir ventas ACTIVAS o sin estado (para compatibilidad)
    const ventas = await this.ventaRepository
      .createQueryBuilder('venta')
      .leftJoinAndSelect('venta.detalles', 'detalles')
      .leftJoinAndSelect('detalles.producto', 'producto')
      .where('venta.clienteId = :clienteId', { clienteId })
      .andWhere('(venta.estado IS NULL OR venta.estado = :estado)', { estado: 'ACTIVA' })
      .orderBy('venta.createdAt', 'DESC')
      .getMany();

    const resumen = {
      totalCompras: ventas.length,
      totalGastado: ventas.reduce((acc, v) => acc + parseFloat(v.total.toString()), 0),
      ticketPromedio: ventas.length > 0
        ? ventas.reduce((acc, v) => acc + parseFloat(v.total.toString()), 0) / ventas.length
        : 0,
      primeraCompra: ventas.length > 0 ? ventas[ventas.length - 1].createdAt : null,
      ultimaCompra: ventas.length > 0 ? ventas[0].createdAt : null,
      ventas,
    };

    return resumen;
  }

  // ========== FUNCIONES AUXILIARES ==========

  private calcularResumenVentas(ventas: Venta[]) {
    // Filtrar solo ventas activas para los cálculos (excluir explícitamente ANULADAS)
    const ventasActivas = ventas.filter((v) => {
      // Incluir solo ventas ACTIVAS o sin estado (null/undefined)
      // Excluir explícitamente las ANULADAS
      if (v.estado === 'ANULADA') return false;
      return v.estado === 'ACTIVA' || v.estado === null || v.estado === undefined;
    });
    const totalVentas = ventasActivas.length;
    
    // Calcular total de ingresos con más validación
    const totalIngresos = ventasActivas.reduce((acc, v) => {
      const totalVenta = v.total;
      let monto = 0;
      
      if (totalVenta !== null && totalVenta !== undefined) {
        if (typeof totalVenta === 'number') {
          monto = totalVenta;
        } else if (typeof totalVenta === 'string') {
          monto = parseFloat(totalVenta) || 0;
        } else {
          monto = Number(totalVenta) || 0;
        }
      }
      
      // Log para depuración
      if (monto > 0) {
        console.log(`  💰 Venta ${v.id} (${v.numeroFactura}): ${monto.toFixed(2)}`);
      }
      
      return acc + monto;
    }, 0);
    
    // Logs de depuración detallados
    const ventasAnuladas = ventas.filter(v => v.estado === 'ANULADA').length;
    const ventasSinEstado = ventas.filter(v => v.estado === null || v.estado === undefined).length;
    const ventasActivasCount = ventas.filter(v => v.estado === 'ACTIVA').length;
    
    console.log(`[ReportesService] calcularResumenVentas:`);
    console.log(`  📊 Total recibido de BD: ${ventas.length}`);
    console.log(`  ✅ ACTIVAS: ${ventasActivasCount}`);
    console.log(`  ❓ Sin estado (NULL): ${ventasSinEstado}`);
    console.log(`  ❌ ANULADAS (no deberían estar aquí): ${ventasAnuladas}`);
    console.log(`  ✅ Total después de filtro: ${totalVentas}`);
    console.log(`  💰 Total ingresos calculado: S/ ${totalIngresos.toFixed(2)}`);
    console.log(`  💰 Total ingresos (formateado): S/ ${parseFloat(totalIngresos.toFixed(2))}`);
    const totalProductos = ventasActivas.reduce(
      (acc, v) => acc + v.detalles.reduce((sum, d) => sum + d.cantidad, 0),
      0,
    );
    const ticketPromedio = totalVentas > 0 ? totalIngresos / totalVentas : 0;
    const totalClientes = new Set(ventasActivas.map((v) => v.clienteId).filter(Boolean)).size;

    const porMetodoPago = ventasActivas.reduce((acc, venta) => {
      const metodo = venta.metodoPago || 'EFECTIVO';
      if (!acc[metodo]) {
        acc[metodo] = { cantidad: 0, monto: 0 };
      }
      acc[metodo].cantidad += 1;
      acc[metodo].monto += parseFloat(venta.total.toString());
      return acc;
    }, {} as Record<string, { cantidad: number; monto: number }>);

    return {
      totalVentas,
      totalIngresos: parseFloat(totalIngresos.toFixed(2)),
      totalProductos,
      ticketPromedio: parseFloat(ticketPromedio.toFixed(2)),
      totalClientes,
      porMetodoPago,
    };
  }

  private agruparVentasPorDia(ventas: Venta[]) {
    // Filtrar solo ventas activas (excluir explícitamente ANULADAS)
    const ventasActivas = ventas.filter((v) => {
      // Excluir explícitamente las ANULADAS
      if (v.estado === 'ANULADA') return false;
      // Incluir solo ventas ACTIVAS o sin estado (null/undefined)
      return v.estado === 'ACTIVA' || v.estado === null || v.estado === undefined;
    });
    const agrupadas = ventasActivas.reduce((acc, venta) => {
      const fecha = venta.createdAt.toISOString().split('T')[0];
      if (!acc[fecha]) {
        acc[fecha] = { fecha, cantidad: 0, monto: 0 };
      }
      acc[fecha].cantidad += 1;
      acc[fecha].monto += parseFloat(venta.total.toString());
      return acc;
    }, {} as Record<string, { fecha: string; cantidad: number; monto: number }>);

    return Object.values(agrupadas).sort((a, b) => a.fecha.localeCompare(b.fecha));
  }
}
