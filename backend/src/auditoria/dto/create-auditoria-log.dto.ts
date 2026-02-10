import { IsString, IsEnum, IsNumber, IsBoolean, IsOptional, IsObject } from 'class-validator';
import { AccionAuditoria } from '../entities/auditoria-log.entity';

export class CreateAuditoriaLogDto {
  @IsNumber()
  @IsOptional()
  usuarioId?: number | null;

  @IsString()
  @IsOptional()
  usuarioNombre?: string | null;

  @IsString()
  modulo: string;

  @IsEnum(AccionAuditoria)
  accion: AccionAuditoria;

  @IsString()
  @IsOptional()
  entidad?: string | null;

  @IsNumber()
  @IsOptional()
  entidadId?: number | null;

  @IsString()
  @IsOptional()
  descripcion?: string | null;

  @IsObject()
  @IsOptional()
  datosAnteriores?: Record<string, any> | null;

  @IsObject()
  @IsOptional()
  datosNuevos?: Record<string, any> | null;

  @IsString()
  @IsOptional()
  ipAddress?: string | null;

  @IsString()
  @IsOptional()
  userAgent?: string | null;

  @IsBoolean()
  @IsOptional()
  exito?: boolean;

  @IsString()
  @IsOptional()
  mensajeError?: string | null;
}
