import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AuditoriaService } from './auditoria.service';
import { CreateAuditoriaLogDto } from './dto/create-auditoria-log.dto';
import { AccionAuditoria } from './entities/auditoria-log.entity';

@Controller('auditoria')
@UseGuards(JwtAuthGuard)
export class AuditoriaController {
  constructor(private readonly auditoriaService: AuditoriaService) {}

  @Get()
  findAll() {
    return this.auditoriaService.findAll();
  }

  @Get('resumen')
  obtenerResumen() {
    return this.auditoriaService.obtenerResumen();
  }

  @Get('usuario/:usuarioId')
  findByUsuario(@Param('usuarioId') usuarioId: string) {
    return this.auditoriaService.findByUsuario(+usuarioId);
  }

  @Get('modulo/:modulo')
  findByModulo(@Param('modulo') modulo: string) {
    return this.auditoriaService.findByModulo(modulo);
  }

  @Get('entidad/:entidad/:entidadId')
  findByEntidad(
    @Param('entidad') entidad: string,
    @Param('entidadId') entidadId: string,
  ) {
    return this.auditoriaService.findByEntidad(entidad, +entidadId);
  }

  @Get('accion/:accion')
  findByAccion(@Param('accion') accion: AccionAuditoria) {
    return this.auditoriaService.findByAccion(accion);
  }

  @Get('fecha')
  findByFecha(
    @Query('fechaInicio') fechaInicio: string,
    @Query('fechaFin') fechaFin: string,
  ) {
    return this.auditoriaService.findByFecha(
      new Date(fechaInicio),
      new Date(fechaFin),
    );
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.auditoriaService.findOne(+id);
  }

  @Post()
  create(@Body() dto: CreateAuditoriaLogDto) {
    return this.auditoriaService.create(dto);
  }
}
