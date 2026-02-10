import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  ParseIntPipe,
  ParseEnumPipe,
} from '@nestjs/common';
import { KardexService } from './kardex.service';
import { CreateMovimientoDto } from './dto/create-movimiento.dto';
import { TipoMovimiento } from './entities/movimiento-inventario.entity';

@Controller('kardex')
export class KardexController {
  constructor(private readonly kardexService: KardexService) {}

  @Post()
  create(@Body() createMovimientoDto: CreateMovimientoDto) {
    return this.kardexService.create(createMovimientoDto);
  }

  @Get()
  findAll(
    @Query('productoId') productoId?: string,
    @Query('fechaInicio') fechaInicio?: string,
    @Query('fechaFin') fechaFin?: string,
    @Query('resumen') resumen?: string,
  ) {
    const fechaInicioDate = fechaInicio ? new Date(`${fechaInicio}T00:00:00.000`) : undefined;
    const fechaFinDate = fechaFin ? new Date(`${fechaFin}T23:59:59.999`) : undefined;

    if (resumen === 'true') {
      return this.kardexService.getResumenKardex(
        productoId ? parseInt(productoId) : undefined,
        fechaInicioDate,
        fechaFinDate,
      );
    }

    if (productoId) {
      return this.kardexService.findByProducto(parseInt(productoId));
    }
    if (fechaInicio && fechaFin) {
      return this.kardexService.findByFechaRange(fechaInicioDate, fechaFinDate);
    }
    return this.kardexService.findAll();
  }

  @Get('producto/:productoId')
  getKardexPorProducto(@Param('productoId', ParseIntPipe) productoId: number) {
    return this.kardexService.getKardexPorProducto(productoId);
  }

  @Get('resumen')
  getResumen(
    @Query('productoId') productoId?: string,
    @Query('fechaInicio') fechaInicio?: string,
    @Query('fechaFin') fechaFin?: string,
  ) {
    const fechaInicioDate = fechaInicio ? new Date(`${fechaInicio}T00:00:00.000`) : undefined;
    const fechaFinDate = fechaFin ? new Date(`${fechaFin}T23:59:59.999`) : undefined;
    return this.kardexService.getResumenKardex(
      productoId ? parseInt(productoId) : undefined,
      fechaInicioDate,
      fechaFinDate,
    );
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.kardexService.findOne(id);
  }
}
