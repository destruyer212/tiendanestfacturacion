import { Controller, Get, Query, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ExportacionService } from './exportacion.service';

@Controller('exportacion')
@UseGuards(JwtAuthGuard)
export class ExportacionController {
  constructor(private readonly exportacionService: ExportacionService) {}

  @Get('inventario')
  async exportarInventario(
    @Res({ passthrough: false }) res: Response,
    @Query('includeInactivos') includeInactivos?: string,
    @Query('categoriaId') categoriaId?: string,
    @Query('busqueda') busqueda?: string,
    @Query('filtroStock') filtroStock?: string,
  ) {
    const include = includeInactivos === 'true';
    const filtros = {
      categoriaId: categoriaId ? Number(categoriaId) : undefined,
      busqueda: busqueda || undefined,
      filtroStock: filtroStock || undefined,
    };
    await this.exportacionService.exportarInventario(res, include, filtros);
  }

  @Get('kardex')
  async exportarKardex(
    @Res() res: Response,
    @Query('fechaInicio') fechaInicio?: string,
    @Query('fechaFin') fechaFin?: string,
    @Query('productoId') productoId?: string,
  ) {
    const fechaInicioDate = fechaInicio ? new Date(fechaInicio) : undefined;
    const fechaFinDate = fechaFin ? new Date(fechaFin) : undefined;
    const productoIdNum = productoId ? Number(productoId) : undefined;

    await this.exportacionService.exportarKardex(
      res,
      fechaInicioDate,
      fechaFinDate,
      productoIdNum,
    );
  }

  @Get('reportes/ventas')
  async exportarReporteVentas(
    @Res() res: Response,
    @Query('tipo') tipo: string,
    @Query('fechaInicio') fechaInicio?: string,
    @Query('fechaFin') fechaFin?: string,
  ) {
    // Parsear fechas correctamente para evitar problemas de zona horaria
    let fechaInicioDate: Date | undefined;
    let fechaFinDate: Date | undefined;
    
    if (fechaInicio) {
      const [anio, mes, dia] = fechaInicio.split('-').map(Number);
      fechaInicioDate = new Date(anio, mes - 1, dia, 0, 0, 0, 0);
    }
    
    if (fechaFin) {
      const [anio, mes, dia] = fechaFin.split('-').map(Number);
      fechaFinDate = new Date(anio, mes - 1, dia, 23, 59, 59, 999);
      console.log(`[ExportacionController] fechaFin parseada: año=${anio}, mes=${mes}, dia=${dia}`);
      console.log(`  - fechaFinDate creada: ${fechaFinDate.toISOString()} (${fechaFinDate.toLocaleString()})`);
      console.log(`  - fechaFinDate día: ${fechaFinDate.getDate()}, mes: ${fechaFinDate.getMonth() + 1}, año: ${fechaFinDate.getFullYear()}`);
    }

    console.log(`[ExportacionController] exportarReporteVentas - Fechas recibidas:`);
    console.log(`  - fechaInicio (string): ${fechaInicio}`);
    console.log(`  - fechaFin (string): ${fechaFin}`);
    console.log(`  - fechaInicioDate: ${fechaInicioDate?.toISOString()} (${fechaInicioDate?.toLocaleString()})`);
    console.log(`  - fechaFinDate: ${fechaFinDate?.toISOString()} (${fechaFinDate?.toLocaleString()})`);

    await this.exportacionService.exportarReporteVentas(
      res,
      tipo,
      fechaInicioDate,
      fechaFinDate,
    );
  }

  @Get('productos')
  async exportarProductos(
    @Res({ passthrough: false }) res: Response,
    @Query('categoriaId') categoriaId?: string,
    @Query('busqueda') busqueda?: string,
    @Query('activo') activo?: string,
  ) {
    const filtros = {
      categoriaId: categoriaId ? Number(categoriaId) : undefined,
      busqueda: busqueda || undefined,
      activo: activo !== undefined ? activo === 'true' : undefined,
    };
    await this.exportacionService.exportarProductos(res, filtros);
  }

  @Get('clientes')
  async exportarClientes(
    @Res({ passthrough: false }) res: Response,
    @Query('busqueda') busqueda?: string,
    @Query('tipoCliente') tipoCliente?: string,
    @Query('activo') activo?: string,
  ) {
    const filtros = {
      busqueda: busqueda || undefined,
      tipoCliente: tipoCliente || undefined,
      activo: activo !== undefined ? activo === 'true' : undefined,
    };
    await this.exportacionService.exportarClientes(res, filtros);
  }

  @Get('ventas')
  async exportarVentas(
    @Res({ passthrough: false }) res: Response,
    @Query('fechaInicio') fechaInicio?: string,
    @Query('fechaFin') fechaFin?: string,
    @Query('clienteId') clienteId?: string,
    @Query('tipoComprobante') tipoComprobante?: string,
  ) {
    const fechaInicioDate = fechaInicio ? new Date(fechaInicio) : undefined;
    const fechaFinDate = fechaFin ? new Date(fechaFin) : undefined;
    const filtros = {
      fechaInicio: fechaInicioDate,
      fechaFin: fechaFinDate,
      clienteId: clienteId ? Number(clienteId) : undefined,
      tipoComprobante: tipoComprobante || undefined,
    };
    await this.exportacionService.exportarVentas(res, filtros);
  }

  @Get('compras')
  async exportarCompras(
    @Res({ passthrough: false }) res: Response,
    @Query('fechaInicio') fechaInicio?: string,
    @Query('fechaFin') fechaFin?: string,
    @Query('proveedorId') proveedorId?: string,
    @Query('estado') estado?: string,
  ) {
    const fechaInicioDate = fechaInicio ? new Date(fechaInicio) : undefined;
    const fechaFinDate = fechaFin ? new Date(fechaFin) : undefined;
    const filtros = {
      fechaInicio: fechaInicioDate,
      fechaFin: fechaFinDate,
      proveedorId: proveedorId ? Number(proveedorId) : undefined,
      estado: estado || undefined,
    };
    await this.exportacionService.exportarCompras(res, filtros);
  }

  @Get('auditoria')
  async exportarAuditoria(
    @Res({ passthrough: false }) res: Response,
    @Query('fechaInicio') fechaInicio?: string,
    @Query('fechaFin') fechaFin?: string,
    @Query('modulo') modulo?: string,
    @Query('accion') accion?: string,
    @Query('exito') exito?: string,
    @Query('usuarioId') usuarioId?: string,
  ) {
    const fechaInicioDate = fechaInicio ? new Date(fechaInicio) : undefined;
    const fechaFinDate = fechaFin ? new Date(fechaFin) : undefined;
    const filtros = {
      fechaInicio: fechaInicioDate,
      fechaFin: fechaFinDate,
      modulo: modulo || undefined,
      accion: accion || undefined,
      exito: exito !== undefined ? exito === 'true' : undefined,
      usuarioId: usuarioId ? Number(usuarioId) : undefined,
    };
    await this.exportacionService.exportarAuditoria(res, filtros);
  }
}
