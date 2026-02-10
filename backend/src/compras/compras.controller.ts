import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ComprasService } from './compras.service';
import { CreateOrdenCompraDto } from './dto/create-orden-compra.dto';
import { UpdateOrdenEstadoDto } from './dto/update-orden-estado.dto';
import { CreateCompraDto } from './dto/create-compra.dto';
import { CreatePagoProveedorDto } from './dto/create-pago-proveedor.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('compras')
export class ComprasController {
  constructor(private readonly comprasService: ComprasService) {}

  // Órdenes de compra

  @Post('ordenes')
  crearOrden(@Body() dto: CreateOrdenCompraDto) {
    return this.comprasService.crearOrden(dto);
  }

  @Get('ordenes')
  listarOrdenes() {
    return this.comprasService.listarOrdenes();
  }

  @Get('ordenes/:id')
  obtenerOrden(@Param('id', ParseIntPipe) id: number) {
    return this.comprasService.obtenerOrden(id);
  }

  @Patch('ordenes/:id/estado')
  actualizarEstadoOrden(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateOrdenEstadoDto,
  ) {
    return this.comprasService.actualizarEstadoOrden(id, dto);
  }

  // Compras (facturas)

  @Post()
  registrarCompra(@Body() dto: CreateCompraDto) {
    return this.comprasService.registrarCompra(dto);
  }

  @Get()
  listarCompras() {
    return this.comprasService.listarCompras();
  }

  @Get(':id')
  obtenerCompra(@Param('id', ParseIntPipe) id: number) {
    return this.comprasService.obtenerCompra(id);
  }

  // Pagos a proveedores

  @Post('pagos')
  registrarPago(@Body() dto: CreatePagoProveedorDto) {
    return this.comprasService.registrarPago(dto);
  }

  @Get('estado-cuenta/:proveedorId')
  estadoCuenta(@Param('proveedorId', ParseIntPipe) proveedorId: number) {
    return this.comprasService.estadoCuentaProveedor(proveedorId);
  }
}

