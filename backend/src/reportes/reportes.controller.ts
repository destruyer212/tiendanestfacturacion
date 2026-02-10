import { Controller, Get, Query, Param, ParseIntPipe } from '@nestjs/common';
import { ReportesService } from './reportes.service';
import { Public } from '../auth/decorators/public.decorator';

@Controller('reportes')
export class ReportesController {
  constructor(private readonly reportesService: ReportesService) {}

  // ========== REPORTES DE VENTAS ==========

  @Public()
  @Get('ventas/diario')
  reporteDiario(@Query('fecha') fecha: string) {
    return this.reportesService.reporteDiario(fecha);
  }

  @Public()
  @Get('ventas/periodo')
  reportePorPeriodo(
    @Query('fechaInicio') fechaInicio: string,
    @Query('fechaFin') fechaFin: string,
  ) {
    return this.reportesService.reportePorPeriodo(fechaInicio, fechaFin);
  }

  @Public()
  @Get('ventas/producto')
  ventasPorProducto(
    @Query('fechaInicio') fechaInicio: string,
    @Query('fechaFin') fechaFin: string,
  ) {
    return this.reportesService.ventasPorProducto(fechaInicio, fechaFin);
  }

  @Public()
  @Get('ventas/categoria')
  ventasPorCategoria(
    @Query('fechaInicio') fechaInicio: string,
    @Query('fechaFin') fechaFin: string,
  ) {
    return this.reportesService.ventasPorCategoria(fechaInicio, fechaFin);
  }

  @Public()
  @Get('ventas/cliente')
  ventasPorCliente(
    @Query('fechaInicio') fechaInicio: string,
    @Query('fechaFin') fechaFin: string,
  ) {
    return this.reportesService.ventasPorCliente(fechaInicio, fechaFin);
  }

  // ========== REPORTES DE INVENTARIO ==========

  @Public()
  @Get('inventario/mas-vendidos')
  productosMasVendidos(
    @Query('limite') limite?: string,
    @Query('fechaInicio') fechaInicio?: string,
    @Query('fechaFin') fechaFin?: string,
  ) {
    return this.reportesService.productosMasVendidos(
      limite ? parseInt(limite) : 10,
      fechaInicio,
      fechaFin,
    );
  }

  @Public()
  @Get('inventario/menos-vendidos')
  productosMenosVendidos(
    @Query('limite') limite?: string,
    @Query('fechaInicio') fechaInicio?: string,
    @Query('fechaFin') fechaFin?: string,
  ) {
    return this.reportesService.productosMenosVendidos(
      limite ? parseInt(limite) : 10,
      fechaInicio,
      fechaFin,
    );
  }

  @Public()
  @Get('inventario/valorizacion')
  valorizacionInventario() {
    return this.reportesService.valorizacionInventario();
  }

  // ========== REPORTES FINANCIEROS ==========

  @Public()
  @Get('financieros/estado-resultados')
  estadoResultados(
    @Query('fechaInicio') fechaInicio: string,
    @Query('fechaFin') fechaFin: string,
  ) {
    return this.reportesService.estadoResultados(fechaInicio, fechaFin);
  }

  @Public()
  @Get('financieros/flujo-caja')
  flujoCaja(
    @Query('fechaInicio') fechaInicio: string,
    @Query('fechaFin') fechaFin: string,
  ) {
    return this.reportesService.flujoCaja(fechaInicio, fechaFin);
  }

  // ========== REPORTES DE CLIENTES ==========

  @Public()
  @Get('clientes/mas-frecuentes')
  clientesMasFrecuentes(@Query('limite') limite?: string) {
    return this.reportesService.clientesMasFrecuentes(
      limite ? parseInt(limite) : 10,
    );
  }

  @Public()
  @Get('clientes/vip')
  clientesVIP(@Query('limite') limite?: string) {
    return this.reportesService.clientesVIP(limite ? parseInt(limite) : 10);
  }

  @Public()
  @Get('clientes/historial/:id')
  historialCliente(@Param('id', ParseIntPipe) id: number) {
    return this.reportesService.historialCliente(id);
  }
}
