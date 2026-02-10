import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ConfiguracionService } from './configuracion.service';
import { CreateImpuestoDto } from './dto/create-impuesto.dto';
import { UpdateImpuestoDto } from './dto/update-impuesto.dto';
import { CreateMetodoPagoDto } from './dto/create-metodo-pago.dto';
import { UpdateMetodoPagoDto } from './dto/update-metodo-pago.dto';
import { CreateImpresoraDto } from './dto/create-impresora.dto';
import { UpdateImpresoraDto } from './dto/update-impresora.dto';
import { CreateSecretoDto } from './dto/create-secreto.dto';
import { UpdateSecretoDto } from './dto/update-secreto.dto';

@Controller('configuracion')
@UseGuards(JwtAuthGuard)
export class ConfiguracionController {
  constructor(private readonly configuracionService: ConfiguracionService) {}

  // ========== IMPUESTOS ==========
  @Get('impuestos')
  findAllImpuestos() {
    return this.configuracionService.findAllImpuestos();
  }

  @Get('impuestos/activos')
  findImpuestosActivos() {
    return this.configuracionService.findImpuestosActivos();
  }

  @Get('impuestos/por-defecto')
  findImpuestoPorDefecto() {
    return this.configuracionService.findImpuestoPorDefecto();
  }

  @Get('impuestos/:id')
  findOneImpuesto(@Param('id') id: string) {
    return this.configuracionService.findOneImpuesto(+id);
  }

  @Post('impuestos')
  createImpuesto(@Body() dto: CreateImpuestoDto) {
    return this.configuracionService.createImpuesto(dto);
  }

  @Patch('impuestos/:id')
  updateImpuesto(@Param('id') id: string, @Body() dto: UpdateImpuestoDto) {
    return this.configuracionService.updateImpuesto(+id, dto);
  }

  @Delete('impuestos/:id')
  removeImpuesto(@Param('id') id: string) {
    return this.configuracionService.removeImpuesto(+id);
  }

  // ========== MÉTODOS DE PAGO ==========
  @Get('metodos-pago')
  findAllMetodosPago() {
    return this.configuracionService.findAllMetodosPago();
  }

  @Get('metodos-pago/activos')
  findMetodosPagoActivos() {
    return this.configuracionService.findMetodosPagoActivos();
  }

  @Get('metodos-pago/:id')
  findOneMetodoPago(@Param('id') id: string) {
    return this.configuracionService.findOneMetodoPago(+id);
  }

  @Post('metodos-pago')
  createMetodoPago(@Body() dto: CreateMetodoPagoDto) {
    return this.configuracionService.createMetodoPago(dto);
  }

  @Patch('metodos-pago/:id')
  updateMetodoPago(@Param('id') id: string, @Body() dto: UpdateMetodoPagoDto) {
    return this.configuracionService.updateMetodoPago(+id, dto);
  }

  @Delete('metodos-pago/:id')
  removeMetodoPago(@Param('id') id: string) {
    return this.configuracionService.removeMetodoPago(+id);
  }

  // ========== IMPRESORAS ==========
  @Get('impresoras')
  findAllImpresoras() {
    return this.configuracionService.findAllImpresoras();
  }

  @Get('impresoras/activas')
  findImpresorasActivas() {
    return this.configuracionService.findImpresorasActivas();
  }

  @Get('impresoras/tipo/:tipo')
  findImpresoraPorTipo(@Param('tipo') tipo: string) {
    return this.configuracionService.findImpresoraPorTipo(tipo);
  }

  @Get('impresoras/:id')
  findOneImpresora(@Param('id') id: string) {
    return this.configuracionService.findOneImpresora(+id);
  }

  @Post('impresoras')
  createImpresora(@Body() dto: CreateImpresoraDto) {
    return this.configuracionService.createImpresora(dto);
  }

  @Patch('impresoras/:id')
  updateImpresora(@Param('id') id: string, @Body() dto: UpdateImpresoraDto) {
    return this.configuracionService.updateImpresora(+id, dto);
  }

  @Delete('impresoras/:id')
  removeImpresora(@Param('id') id: string) {
    return this.configuracionService.removeImpresora(+id);
  }

  // ========== SECRETOS ==========
  @Get('secretos')
  findAllSecretos() {
    return this.configuracionService.findAllSecretos();
  }

  @Post('secretos')
  createSecreto(@Body() dto: CreateSecretoDto) {
    return this.configuracionService.createSecreto(dto);
  }

  @Patch('secretos/:id')
  updateSecreto(@Param('id') id: string, @Body() dto: UpdateSecretoDto) {
    return this.configuracionService.updateSecreto(+id, dto);
  }
}
