import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, Like } from 'typeorm';
import * as ExcelJS from 'exceljs';
import { Response } from 'express';
import { Producto } from '../productos/entities/producto.entity';
import { MovimientoInventario } from '../kardex/entities/movimiento-inventario.entity';
import { Cliente } from '../clientes/entities/cliente.entity';
import { Venta } from '../ventas/entities/venta.entity';
import { OrdenCompra } from '../compras/entities/orden-compra.entity';
import { AuditoriaLog } from '../auditoria/entities/auditoria-log.entity';

@Injectable()
export class ExportacionService {
  private readonly BATCH_SIZE = 1000; // Procesar 1000 registros a la vez

  constructor(
    @InjectRepository(Producto)
    private productoRepository: Repository<Producto>,
    @InjectRepository(MovimientoInventario)
    private movimientoRepository: Repository<MovimientoInventario>,
    @InjectRepository(Cliente)
    private clienteRepository: Repository<Cliente>,
    @InjectRepository(Venta)
    private ventaRepository: Repository<Venta>,
    @InjectRepository(OrdenCompra)
    private ordenCompraRepository: Repository<OrdenCompra>,
    @InjectRepository(AuditoriaLog)
    private auditoriaRepository: Repository<AuditoriaLog>,
  ) {}

  /**
   * Exporta el inventario completo a Excel con procesamiento por bloques
   */
  async exportarInventario(
    res: Response,
    includeInactivos: boolean = false,
    filtros?: {
      categoriaId?: number;
      busqueda?: string;
      filtroStock?: string;
    },
  ): Promise<void> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Inventario');

    // Configurar ancho de columnas PRIMERO
    worksheet.getColumn(1).width = 15; // Código
    worksheet.getColumn(2).width = 20; // Código de Barras
    worksheet.getColumn(3).width = 40; // Producto
    worksheet.getColumn(4).width = 25; // Categoría
    worksheet.getColumn(5).width = 12; // Precio
    worksheet.getColumn(6).width = 10; // Stock
    worksheet.getColumn(7).width = 15; // Valor Total
    worksheet.getColumn(8).width = 15; // Estado

    // Agregar encabezados usando addRow con array - esto asegura columnas separadas
    worksheet.addRow([
      'Código',
      'Código de Barras',
      'Producto',
      'Categoría',
      'Precio',
      'Stock',
      'Valor Total',
      'Estado',
    ]);
    
    // Obtener la fila de encabezados para aplicar estilos
    const headerRow = worksheet.getRow(1);

    // Estilo para el encabezado
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' },
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

    // Construir condiciones de búsqueda con filtros
    const where: any = includeInactivos ? {} : { activo: true };
    
    if (filtros?.categoriaId) {
      where.categoriaId = filtros.categoriaId;
    }
    
    if (filtros?.busqueda) {
      where.nombre = Like(`%${filtros.busqueda}%`);
    }

    // Contar total de productos con filtros
    const totalProductos = await this.productoRepository.count({ where });

    let offset = 0;
    let processed = 0;

    // Procesar por bloques
    while (offset < totalProductos) {
      const productos = await this.productoRepository.find({
        where,
        relations: ['categoria'],
        order: { nombre: 'ASC' },
        skip: offset,
        take: this.BATCH_SIZE,
      });
      
      // Aplicar filtro de stock en memoria si es necesario
      let productosFiltrados = productos;
      if (filtros?.filtroStock) {
        productosFiltrados = productos.filter((producto) => {
          const stock = Number(producto.stock);
          if (filtros.filtroStock === 'sin-stock') return stock === 0;
          if (filtros.filtroStock === 'bajo-stock') return stock > 0 && stock < 10;
          if (filtros.filtroStock === 'normal') return stock >= 10 && stock < 50;
          if (filtros.filtroStock === 'alto') return stock >= 50;
          return true;
        });
      }

      for (const producto of productosFiltrados) {
        const precio = Number(producto.precio);
        const stock = Number(producto.stock);
        const valorTotal = stock * precio;
        const estado = producto.activo
          ? stock === 0
            ? 'Sin Stock'
            : stock < 10
              ? 'Bajo Stock'
              : 'Disponible'
          : 'Inactivo';

        // Agregar fila con array de valores - esto asegura que cada valor vaya a su columna correcta
        const row = worksheet.addRow([
          String(producto.codigo || 'N/A'),                    // Columna 1 (A): Código
          String(producto.codigoBarras || ''),                 // Columna 2 (B): Código de Barras
          String(producto.nombre || ''),                       // Columna 3 (C): Producto
          String(producto.categoria?.nombre || 'Sin categoría'), // Columna 4 (D): Categoría
          precio,                                               // Columna 5 (E): Precio
          stock,                                                // Columna 6 (F): Stock
          valorTotal,                                           // Columna 7 (G): Valor Total
          String(estado),                                       // Columna 8 (H): Estado
        ]);
        
        // Aplicar formato numérico a las celdas numéricas
        row.getCell(5).numFmt = '#,##0.00';
        row.getCell(6).numFmt = '#,##0';
        row.getCell(7).numFmt = '#,##0.00';

        processed++;
      }

      offset += this.BATCH_SIZE;
    }

    // Formatear columnas numéricas usando índices de columna (aplicar a todas las filas)
    worksheet.getColumn(5).numFmt = '#,##0.00'; // Columna E: Precio
    worksheet.getColumn(5).alignment = { horizontal: 'right', vertical: 'middle' };
    
    worksheet.getColumn(6).numFmt = '#,##0'; // Columna F: Stock
    worksheet.getColumn(6).alignment = { horizontal: 'right', vertical: 'middle' };
    
    worksheet.getColumn(7).numFmt = '#,##0.00'; // Columna G: Valor Total
    worksheet.getColumn(7).alignment = { horizontal: 'right', vertical: 'middle' };
    
    // Alineación para columnas de texto
    worksheet.getColumn(1).alignment = { horizontal: 'left', vertical: 'middle' }; // Código
    worksheet.getColumn(2).alignment = { horizontal: 'left', vertical: 'middle' }; // Código de Barras
    worksheet.getColumn(3).alignment = { horizontal: 'left', vertical: 'middle' }; // Producto
    worksheet.getColumn(4).alignment = { horizontal: 'left', vertical: 'middle' }; // Categoría
    worksheet.getColumn(8).alignment = { horizontal: 'left', vertical: 'middle' }; // Estado

    // Aplicar bordes y alineación a todas las celdas
    worksheet.eachRow((row, rowNumber) => {
      row.eachCell((cell, colNumber) => {
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' },
        };
        
        // Mantener alineación de columnas numéricas
        if (rowNumber > 1) {
          const col = worksheet.getColumn(colNumber);
          const colKey = col.key;
          if (colKey !== 'precio' && colKey !== 'stock' && colKey !== 'valorTotal') {
            cell.alignment = { vertical: 'middle', horizontal: 'left' };
          }
        }
      });
    });
    
    // Congelar la primera fila (encabezados)
    worksheet.views = [
      {
        state: 'frozen',
        ySplit: 1,
      },
    ];

    // Generar el buffer del archivo Excel
    const buffer = await workbook.xlsx.writeBuffer();
    
    // Convertir a Buffer de Node.js
    let nodeBuffer: Buffer;
    if (Buffer.isBuffer(buffer)) {
      nodeBuffer = buffer;
    } else if (buffer instanceof ArrayBuffer) {
      nodeBuffer = Buffer.from(buffer);
    } else {
      // Fallback: convertir desde cualquier tipo
      const uint8Array = new Uint8Array(buffer as ArrayBuffer);
      nodeBuffer = Buffer.from(uint8Array);
    }
    
    // Verificar que el buffer tenga contenido
    if (!nodeBuffer || nodeBuffer.length === 0) {
      throw new Error('Error al generar el archivo Excel: buffer vacío');
    }
    
    // Verificar que el buffer tenga la firma de un archivo ZIP (los .xlsx son archivos ZIP)
    // Los archivos ZIP/Excel comienzan con PK (50 4B en hex)
    const isExcelFile = nodeBuffer[0] === 0x50 && nodeBuffer[1] === 0x4B;
    console.log('🔍 Verificación de archivo Excel:');
    console.log('  - Tamaño del buffer:', nodeBuffer.length, 'bytes');
    console.log('  - Primeros bytes (hex):', nodeBuffer.slice(0, 4).toString('hex'));
    console.log('  - Primeros bytes (ascii):', nodeBuffer.slice(0, 4).toString('ascii'));
    console.log('  - Es archivo Excel válido:', isExcelFile);
    
    if (!isExcelFile) {
      console.error('❌ ERROR: El archivo generado NO es un archivo Excel válido');
      console.error('  Primeros 50 bytes (hex):', nodeBuffer.slice(0, 50).toString('hex'));
      console.error('  Primeros 50 bytes (texto):', nodeBuffer.slice(0, 50).toString('utf8'));
      throw new Error('Error: El archivo generado no es un archivo Excel válido. Los primeros bytes deberían ser PK (0x50 0x4B)');
    }
    
    // Configurar respuesta HTTP - Asegurar que sea un archivo Excel binario
    const filename = `inventario_${new Date().toISOString().split('T')[0]}.xlsx`;
    
    console.log('📤 Enviando archivo Excel:');
    console.log('  - Nombre:', filename);
    console.log('  - Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    console.log('  - Tamaño:', nodeBuffer.length, 'bytes');
    
    // IMPORTANTE: NO usar res.json() - usar res.send() directamente con el buffer
    // Configurar headers ANTES de enviar
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', nodeBuffer.length.toString());
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition, Content-Length, Content-Type');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    
    // Enviar el buffer como respuesta binaria - usar send() directamente
    res.send(nodeBuffer);
  }

  /**
   * Exporta el kardex a Excel con procesamiento por bloques
   */
  async exportarKardex(
    res: Response,
    fechaInicio?: Date,
    fechaFin?: Date,
    productoId?: number,
  ): Promise<void> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Kardex');

    // Configurar columnas
    worksheet.columns = [
      { header: 'Fecha', key: 'fecha', width: 20 },
      { header: 'Producto', key: 'producto', width: 40 },
      { header: 'Código', key: 'codigo', width: 15 },
      { header: 'Tipo', key: 'tipo', width: 12 },
      { header: 'Cantidad', key: 'cantidad', width: 12 },
      { header: 'Stock Anterior', key: 'stockAnterior', width: 15 },
      { header: 'Stock Nuevo', key: 'stockNuevo', width: 15 },
      { header: 'Precio Unitario', key: 'precioUnitario', width: 15 },
      { header: 'Motivo', key: 'motivo', width: 30 },
      { header: 'Referencia', key: 'referencia', width: 20 },
    ];

    // Estilo para el encabezado
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' },
    };
    worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    worksheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };

    // Construir condiciones de búsqueda
    const where: any = {};
    if (productoId) {
      where.productoId = productoId;
    }
    if (fechaInicio && fechaFin) {
      where.fecha = Between(fechaInicio, fechaFin);
    } else if (fechaInicio) {
      where.fecha = Between(fechaInicio, new Date());
    } else if (fechaFin) {
      where.fecha = Between(new Date(0), fechaFin);
    }

    // Contar total de movimientos
    const totalMovimientos = await this.movimientoRepository.count({
      where,
      relations: ['producto'],
    });

    let offset = 0;
    let processed = 0;

    // Procesar por bloques
    while (offset < totalMovimientos) {
      const movimientos = await this.movimientoRepository.find({
        where,
        relations: ['producto'],
        order: { fecha: 'DESC' },
        skip: offset,
        take: this.BATCH_SIZE,
      });

      for (const mov of movimientos) {
        const fecha = new Date(mov.fecha);
        worksheet.addRow({
          fecha: fecha.toLocaleString('es-PE'),
          producto: mov.producto?.nombre || '',
          codigo: mov.producto?.codigo || '',
          tipo: mov.tipo,
          cantidad: mov.cantidad,
          stockAnterior: mov.stockAnterior,
          stockNuevo: mov.stockNuevo,
          precioUnitario: mov.precioUnitario ? Number(mov.precioUnitario).toFixed(2) : '',
          motivo: mov.motivo || '',
          referencia: mov.referencia || '',
        });

        processed++;
      }

      offset += this.BATCH_SIZE;
    }

    // Formatear columnas
    worksheet.getColumn('cantidad').numFmt = '#,##0';
    worksheet.getColumn('stockAnterior').numFmt = '#,##0';
    worksheet.getColumn('stockNuevo').numFmt = '#,##0';
    worksheet.getColumn('precioUnitario').numFmt = '#,##0.00';

    // Aplicar bordes
    worksheet.eachRow((row, rowNumber) => {
      row.eachCell((cell) => {
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' },
        };
        if (rowNumber > 1) {
          cell.alignment = { vertical: 'middle', horizontal: 'left' };
        }
      });
    });

    // Configurar respuesta HTTP
    // Generar el buffer del archivo Excel PRIMERO
    const buffer = await workbook.xlsx.writeBuffer();
    
    const filename = `kardex_${new Date().toISOString().split('T')[0]}.xlsx`;
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);
    
    // Convertir a Buffer de Node.js si es necesario
    const nodeBuffer = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
    res.setHeader('Content-Length', nodeBuffer.length.toString());
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition, Content-Length');

    res.send(nodeBuffer);
  }

  /**
   * Exporta reportes de ventas a Excel
   */
  async exportarReporteVentas(
    res: Response,
    tipo: string,
    fechaInicio?: Date,
    fechaFin?: Date,
  ): Promise<void> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Reporte de Ventas');

    // Configurar columnas para el reporte de ventas
    worksheet.columns = [
      { header: 'Fecha', key: 'fecha', width: 20 },
      { header: 'N° Factura', key: 'numeroFactura', width: 20 },
      { header: 'Cliente', key: 'cliente', width: 40 },
      { header: 'Productos', key: 'productos', width: 10 },
      { header: 'Subtotal', key: 'subtotal', width: 15 },
      { header: 'Impuesto', key: 'impuesto', width: 15 },
      { header: 'Total', key: 'total', width: 15 },
      { header: 'Método Pago', key: 'metodoPago', width: 15 },
      { header: 'Estado', key: 'estado', width: 15 },
    ];

    // Estilo del encabezado
    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' },
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

    // Construir filtros de fecha correctamente
    // Las fechas ya vienen parseadas del controlador como Date, solo ajustamos las horas
    // IMPORTANTE: Usar directamente la fecha sin crear nueva instancia para evitar problemas de zona horaria
    let inicio: Date | undefined;
    let fin: Date | undefined;
    
    if (fechaInicio) {
      // IMPORTANTE: Extraer año, mes y día de la fecha recibida para recrearla en hora local
      // Esto evita problemas de zona horaria al copiar la fecha
      const anio = fechaInicio.getFullYear();
      const mes = fechaInicio.getMonth();
      const dia = fechaInicio.getDate();
      inicio = new Date(anio, mes, dia, 0, 0, 0, 0);
      console.log(`[ExportacionService] fechaInicio reconstruida: año=${anio}, mes=${mes + 1}, dia=${dia}`);
    }
    
    if (fechaFin) {
      // IMPORTANTE: Extraer año, mes y día de la fecha recibida para recrearla en hora local
      // Esto evita problemas de zona horaria al copiar la fecha
      const anio = fechaFin.getFullYear();
      const mes = fechaFin.getMonth();
      const dia = fechaFin.getDate();
      fin = new Date(anio, mes, dia, 23, 59, 59, 999);
      console.log(`[ExportacionService] fechaFin reconstruida: año=${anio}, mes=${mes + 1}, dia=${dia}`);
    }

    console.log(`[ExportacionService] exportarReporteVentas - Fechas procesadas:`);
    console.log(`  - fechaInicio recibida: ${fechaInicio?.toISOString()} (${fechaInicio?.toLocaleString()})`);
    console.log(`  - fechaFin recibida: ${fechaFin?.toISOString()} (${fechaFin?.toLocaleString()})`);
    console.log(`  - inicio procesado: ${inicio?.toISOString()} (${inicio?.toLocaleString()})`);
    console.log(`  - fin procesado: ${fin?.toISOString()} (${fin?.toLocaleString()})`);
    console.log(`  - fin día: ${fin?.getDate()}, mes: ${fin?.getMonth() + 1}, año: ${fin?.getFullYear()}`);

    // Obtener ventas con los filtros aplicados usando QueryBuilder para mayor control
    let query = this.ventaRepository
      .createQueryBuilder('venta')
      .leftJoinAndSelect('venta.cliente', 'cliente')
      .leftJoinAndSelect('venta.detalles', 'detalles')
      .orderBy('venta.createdAt', 'DESC');

    if (inicio && fin) {
      query = query.where('venta.createdAt >= :inicio', { inicio }).andWhere('venta.createdAt <= :fin', { fin });
    } else if (inicio) {
      query = query.where('venta.createdAt >= :inicio', { inicio });
    } else if (fin) {
      query = query.where('venta.createdAt <= :fin', { fin });
    }

    const ventas = await query.getMany();

    console.log(`[ExportacionService] exportarReporteVentas: ${ventas.length} ventas encontradas para exportar`);
    console.log(`  - Filtros recibidos: fechaInicio=${fechaInicio?.toISOString()}, fechaFin=${fechaFin?.toISOString()}`);
    console.log(`  - Fechas procesadas: inicio=${inicio?.toISOString()}, fin=${fin?.toISOString()}`);
    
    if (ventas.length === 0) {
      console.warn(`⚠️ No se encontraron ventas con los filtros aplicados. Verificar fechas.`);
      console.warn(`  - Intentando obtener todas las ventas para debug...`);
      const todasLasVentas = await this.ventaRepository.find({ take: 5, order: { createdAt: 'DESC' } });
      console.warn(`  - Últimas 5 ventas en BD: ${todasLasVentas.map(v => `${v.numeroFactura} (${new Date(v.createdAt).toLocaleDateString()})`).join(', ')}`);
    } else {
      console.log(`  - Primera venta: ${ventas[0].numeroFactura} (${new Date(ventas[0].createdAt).toLocaleString()})`);
      console.log(`  - Última venta: ${ventas[ventas.length - 1].numeroFactura} (${new Date(ventas[ventas.length - 1].createdAt).toLocaleString()})`);
    }

    // Agregar cada venta al Excel
    let filasAgregadas = 0;
    for (const venta of ventas) {
      const fecha = new Date(venta.createdAt);
      const estado = venta.estado === 'ANULADA' ? 'ANULADA' : (venta.estado || 'ACTIVA');
      const cantidadProductos = venta.detalles ? venta.detalles.length : 0;
      
      worksheet.addRow({
        fecha: fecha.toLocaleString('es-PE'),
        numeroFactura: venta.numeroFactura,
        cliente: venta.cliente
          ? `${venta.cliente.nombre} ${venta.cliente.apellido || ''}`.trim()
          : 'Cliente General',
        productos: cantidadProductos,
        subtotal: Number(venta.subtotal),
        impuesto: Number(venta.impuesto),
        total: Number(venta.total),
        metodoPago: venta.metodoPago || 'EFECTIVO',
        estado: estado,
      });
      filasAgregadas++;
    }
    
    console.log(`[ExportacionService] exportarReporteVentas: ${filasAgregadas} filas agregadas al Excel`);

    // Formato numérico para columnas de dinero
    worksheet.getColumn('subtotal').numFmt = '#,##0.00';
    worksheet.getColumn('impuesto').numFmt = '#,##0.00';
    worksheet.getColumn('total').numFmt = '#,##0.00';

    // Aplicar bordes a todas las celdas
    worksheet.eachRow((row) => {
      row.eachCell((cell) => {
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' },
        };
      });
    });

    // Generar el buffer del archivo Excel
    const buffer = await workbook.xlsx.writeBuffer();
    const nodeBuffer = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
    
    const filename = `reporte_ventas_${fechaInicio?.toISOString().split('T')[0] || 'inicio'}_${fechaFin?.toISOString().split('T')[0] || 'hoy'}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);
    res.setHeader('Content-Length', nodeBuffer.length.toString());
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition, Content-Length, Content-Type');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    res.send(nodeBuffer);
  }

  /**
   * Exporta productos a Excel
   */
  async exportarProductos(
    res: Response,
    filtros?: {
      categoriaId?: number;
      busqueda?: string;
      activo?: boolean;
    },
  ): Promise<void> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Productos');

    // Configurar columnas
    worksheet.columns = [
      { header: 'Código', key: 'codigo', width: 15 },
      { header: 'Código de Barras', key: 'codigoBarras', width: 20 },
      { header: 'Nombre', key: 'nombre', width: 40 },
      { header: 'Descripción', key: 'descripcion', width: 50 },
      { header: 'Categoría', key: 'categoria', width: 25 },
      { header: 'Precio', key: 'precio', width: 12 },
      { header: 'Stock', key: 'stock', width: 10 },
      { header: 'Estado', key: 'estado', width: 12 },
    ];

    // Estilo para el encabezado
    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' },
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

    // Construir condiciones de búsqueda
    const where: any = {};
    if (filtros?.categoriaId) {
      where.categoriaId = filtros.categoriaId;
    }
    if (filtros?.busqueda) {
      where.nombre = Like(`%${filtros.busqueda}%`);
    }
    if (filtros?.activo !== undefined) {
      where.activo = filtros.activo;
    }

    const productos = await this.productoRepository.find({
      where,
      relations: ['categoria'],
      order: { nombre: 'ASC' },
    });

    for (const producto of productos) {
      worksheet.addRow({
        codigo: producto.codigo || 'N/A',
        codigoBarras: producto.codigoBarras || '',
        nombre: producto.nombre,
        descripcion: producto.descripcion || '',
        categoria: producto.categoria?.nombre || 'Sin categoría',
        precio: Number(producto.precio),
        stock: Number(producto.stock),
        estado: producto.activo ? 'Activo' : 'Inactivo',
      });
    }

    // Formatear columnas numéricas
    worksheet.getColumn('precio').numFmt = '#,##0.00';
    worksheet.getColumn('stock').numFmt = '#,##0';

    // Aplicar bordes
    worksheet.eachRow((row) => {
      row.eachCell((cell) => {
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' },
        };
      });
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const nodeBuffer = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);

    const filename = `productos_${new Date().toISOString().split('T')[0]}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', nodeBuffer.length.toString());
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition, Content-Length, Content-Type');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    res.send(nodeBuffer);
  }

  /**
   * Exporta clientes a Excel
   */
  async exportarClientes(
    res: Response,
    filtros?: {
      busqueda?: string;
      tipoCliente?: string;
      activo?: boolean;
    },
  ): Promise<void> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Clientes');

    worksheet.columns = [
      { header: 'ID', key: 'id', width: 8 },
      { header: 'Nombre', key: 'nombre', width: 30 },
      { header: 'Apellido', key: 'apellido', width: 30 },
      { header: 'Tipo', key: 'tipo', width: 12 },
      { header: 'DNI', key: 'dni', width: 15 },
      { header: 'RUC', key: 'ruc', width: 15 },
      { header: 'Razón Social', key: 'razonSocial', width: 40 },
      { header: 'Estado', key: 'estado', width: 12 },
    ];

    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' },
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

    const where: any = {};
    if (filtros?.busqueda) {
      where.nombre = Like(`%${filtros.busqueda}%`);
    }
    if (filtros?.tipoCliente) {
      where.tipoCliente = filtros.tipoCliente;
    }
    if (filtros?.activo !== undefined) {
      where.activo = filtros.activo;
    }

    const clientes = await this.clienteRepository.find({
      where,
      order: { nombre: 'ASC' },
    });

    for (const cliente of clientes) {
      worksheet.addRow({
        id: cliente.id,
        nombre: cliente.nombre,
        apellido: cliente.apellido || '',
        tipo: cliente.tipoCliente,
        dni: cliente.dni || '',
        ruc: cliente.ruc || '',
        razonSocial: cliente.razonSocial || '',
        estado: cliente.activo ? 'Activo' : 'Inactivo',
      });
    }

    worksheet.eachRow((row) => {
      row.eachCell((cell) => {
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' },
        };
      });
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const nodeBuffer = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);

    const filename = `clientes_${new Date().toISOString().split('T')[0]}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', nodeBuffer.length.toString());
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition, Content-Length, Content-Type');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    res.send(nodeBuffer);
  }

  /**
   * Exporta ventas a Excel con filtros
   */
  async exportarVentas(
    res: Response,
    filtros?: {
      fechaInicio?: Date;
      fechaFin?: Date;
      clienteId?: number;
      tipoComprobante?: string;
    },
  ): Promise<void> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Ventas');

    worksheet.columns = [
      { header: 'N° Factura', key: 'numeroFactura', width: 15 },
      { header: 'Fecha', key: 'fecha', width: 20 },
      { header: 'Cliente', key: 'cliente', width: 40 },
      { header: 'Tipo', key: 'tipo', width: 15 },
      { header: 'Subtotal', key: 'subtotal', width: 15 },
      { header: 'Impuesto', key: 'impuesto', width: 15 },
      { header: 'Total', key: 'total', width: 15 },
      { header: 'Método Pago', key: 'metodoPago', width: 15 },
      { header: 'Estado', key: 'estado', width: 15 },
    ];

    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' },
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

    const where: any = {};
    if (filtros?.fechaInicio && filtros?.fechaFin) {
      where.createdAt = Between(filtros.fechaInicio, filtros.fechaFin);
    } else if (filtros?.fechaInicio) {
      where.createdAt = Between(filtros.fechaInicio, new Date());
    } else if (filtros?.fechaFin) {
      where.createdAt = Between(new Date(0), filtros.fechaFin);
    }
    if (filtros?.clienteId) {
      where.clienteId = filtros.clienteId;
    }
    if (filtros?.tipoComprobante) {
      where.tipoComprobante = filtros.tipoComprobante;
    }

    const ventas = await this.ventaRepository.find({
      where,
      relations: ['cliente'],
      order: { createdAt: 'DESC' },
    });

    for (const venta of ventas) {
      const fecha = new Date(venta.createdAt);
      const estado = venta.estado === 'ANULADA' ? 'ANULADA' : (venta.estado || 'ACTIVA');
      worksheet.addRow({
        numeroFactura: venta.numeroFactura,
        fecha: fecha.toLocaleString('es-PE'),
        cliente: venta.cliente
          ? `${venta.cliente.nombre} ${venta.cliente.apellido || ''}`.trim()
          : 'Cliente General',
        tipo: venta.tipoComprobante,
        subtotal: Number(venta.subtotal),
        impuesto: Number(venta.impuesto),
        total: Number(venta.total),
        metodoPago: venta.metodoPago || 'EFECTIVO',
        estado: estado,
      });
    }

    worksheet.getColumn('subtotal').numFmt = '#,##0.00';
    worksheet.getColumn('impuesto').numFmt = '#,##0.00';
    worksheet.getColumn('total').numFmt = '#,##0.00';

    worksheet.eachRow((row) => {
      row.eachCell((cell) => {
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' },
        };
      });
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const nodeBuffer = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);

    const filename = `ventas_${new Date().toISOString().split('T')[0]}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', nodeBuffer.length.toString());
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition, Content-Length, Content-Type');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    res.send(nodeBuffer);
  }

  /**
   * Exporta órdenes de compra a Excel con filtros
   */
  async exportarCompras(
    res: Response,
    filtros?: {
      fechaInicio?: Date;
      fechaFin?: Date;
      proveedorId?: number;
      estado?: string;
    },
  ): Promise<void> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Órdenes de Compra');

    worksheet.columns = [
      { header: 'ID', key: 'id', width: 8 },
      { header: 'Fecha', key: 'fecha', width: 20 },
      { header: 'Proveedor', key: 'proveedor', width: 40 },
      { header: 'Estado', key: 'estado', width: 15 },
      { header: 'Subtotal', key: 'subtotal', width: 15 },
      { header: 'Impuesto', key: 'impuesto', width: 15 },
      { header: 'Total', key: 'total', width: 15 },
      { header: 'Observaciones', key: 'observaciones', width: 40 },
    ];

    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' },
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

    const where: any = {};
    if (filtros?.fechaInicio && filtros?.fechaFin) {
      where.fecha = Between(filtros.fechaInicio, filtros.fechaFin);
    } else if (filtros?.fechaInicio) {
      where.fecha = Between(filtros.fechaInicio, new Date());
    } else if (filtros?.fechaFin) {
      where.fecha = Between(new Date(0), filtros.fechaFin);
    }
    if (filtros?.proveedorId) {
      where.proveedorId = filtros.proveedorId;
    }
    if (filtros?.estado) {
      where.estado = filtros.estado;
    }

    const ordenes = await this.ordenCompraRepository.find({
      where,
      relations: ['proveedor'],
      order: { fecha: 'DESC' },
    });

    for (const orden of ordenes) {
      const fecha = new Date(orden.fecha);
      worksheet.addRow({
        id: orden.id,
        fecha: fecha.toLocaleString('es-PE'),
        proveedor: orden.proveedor?.nombre || 'N/A',
        estado: orden.estado,
        subtotal: Number(orden.subtotal),
        impuesto: Number(orden.impuesto),
        total: Number(orden.total),
        observaciones: orden.observaciones || '',
      });
    }

    worksheet.getColumn('subtotal').numFmt = '#,##0.00';
    worksheet.getColumn('impuesto').numFmt = '#,##0.00';
    worksheet.getColumn('total').numFmt = '#,##0.00';

    worksheet.eachRow((row) => {
      row.eachCell((cell) => {
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' },
        };
      });
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const nodeBuffer = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);

    const filename = `compras_${new Date().toISOString().split('T')[0]}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', nodeBuffer.length.toString());
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition, Content-Length, Content-Type');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    res.send(nodeBuffer);
  }

  /**
   * Exporta auditoría a Excel con filtros
   */
  async exportarAuditoria(
    res: Response,
    filtros?: {
      fechaInicio?: Date;
      fechaFin?: Date;
      modulo?: string;
      accion?: string;
      exito?: boolean;
      usuarioId?: number;
    },
  ): Promise<void> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Auditoría');

    worksheet.columns = [
      { header: 'Fecha', key: 'fecha', width: 20 },
      { header: 'Usuario', key: 'usuario', width: 30 },
      { header: 'Módulo', key: 'modulo', width: 20 },
      { header: 'Acción', key: 'accion', width: 15 },
      { header: 'Entidad', key: 'entidad', width: 20 },
      { header: 'ID Entidad', key: 'entidadId', width: 12 },
      { header: 'Descripción', key: 'descripcion', width: 50 },
      { header: 'Éxito', key: 'exito', width: 10 },
      { header: 'IP', key: 'ip', width: 15 },
    ];

    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' },
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

    const where: any = {};
    if (filtros?.fechaInicio && filtros?.fechaFin) {
      where.createdAt = Between(filtros.fechaInicio, filtros.fechaFin);
    } else if (filtros?.fechaInicio) {
      where.createdAt = Between(filtros.fechaInicio, new Date());
    } else if (filtros?.fechaFin) {
      where.createdAt = Between(new Date(0), filtros.fechaFin);
    }
    if (filtros?.modulo) {
      where.modulo = filtros.modulo;
    }
    if (filtros?.accion) {
      where.accion = filtros.accion;
    }
    if (filtros?.exito !== undefined) {
      where.exito = filtros.exito;
    }
    if (filtros?.usuarioId) {
      where.usuarioId = filtros.usuarioId;
    }

    const logs = await this.auditoriaRepository.find({
      where,
      relations: ['usuario'],
      order: { createdAt: 'DESC' },
      take: 10000, // Limitar a 10000 registros
    });

    for (const log of logs) {
      const fecha = new Date(log.createdAt);
      worksheet.addRow({
        fecha: fecha.toLocaleString('es-PE'),
        usuario: log.usuarioNombre || log.usuario?.nombre || 'N/A',
        modulo: log.modulo,
        accion: log.accion,
        entidad: log.entidad || '',
        entidadId: log.entidadId || '',
        descripcion: log.descripcion || '',
        exito: log.exito ? 'Sí' : 'No',
        ip: log.ipAddress || '',
      });
    }

    worksheet.eachRow((row) => {
      row.eachCell((cell) => {
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' },
        };
      });
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const nodeBuffer = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);

    const filename = `auditoria_${new Date().toISOString().split('T')[0]}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', nodeBuffer.length.toString());
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition, Content-Length, Content-Type');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    res.send(nodeBuffer);
  }
}
