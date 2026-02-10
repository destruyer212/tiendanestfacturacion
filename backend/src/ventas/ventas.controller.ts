import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  ParseIntPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import { VentasService } from './ventas.service';
import { CreateVentaDto } from './dto/create-venta.dto';
import { AnularVentaDto } from './dto/anular-venta.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('ventas')
@UseGuards(JwtAuthGuard)
export class VentasController {
  constructor(private readonly ventasService: VentasService) {}

  @Post()
  create(@Body() createVentaDto: CreateVentaDto, @CurrentUser() user?: any) {
    return this.ventasService.create(createVentaDto, user?.userId, user?.nombre || user?.username);
  }

  @Get()
  findAll() {
    return this.ventasService.findAll();
  }

  @Get('historial')
  historial(
    @Query('fechaInicio') fechaInicio?: string,
    @Query('fechaFin') fechaFin?: string,
    @Query('cliente') cliente?: string,
    @Query('tipoComprobante') tipoComprobante?: string,
    @Query('minTotal') minTotal?: string,
    @Query('maxTotal') maxTotal?: string,
  ) {
    return this.ventasService.findHistorial({
      fechaInicio,
      fechaFin,
      cliente,
      tipoComprobante,
      minTotal,
      maxTotal,
    });
  }

  @Get('factura/:numeroFactura')
  findByNumeroFactura(@Param('numeroFactura') numeroFactura: string) {
    return this.ventasService.findByNumeroFactura(numeroFactura);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.ventasService.findOne(id);
  }

  @Patch(':id/anular')
  anular(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AnularVentaDto,
    @CurrentUser() user?: any,
  ) {
    return this.ventasService.anularVenta(
      id,
      dto.motivo,
      user?.userId,
      user?.nombre || user?.username,
    );
  }
}
