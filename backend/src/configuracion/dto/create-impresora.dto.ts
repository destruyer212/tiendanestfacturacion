import { IsString, IsEnum, IsBoolean, IsOptional, IsNumber, IsObject, Min } from 'class-validator';
import { TipoImpresora } from '../entities/configuracion-impresora.entity';

export class CreateImpresoraDto {
  @IsString()
  nombre: string;

  @IsEnum(TipoImpresora)
  tipo: TipoImpresora;

  @IsBoolean()
  @IsOptional()
  activa?: boolean;

  @IsString()
  @IsOptional()
  nombreImpresora?: string;

  @IsNumber()
  @Min(1)
  @IsOptional()
  anchoPapel?: number;

  @IsNumber()
  @Min(1)
  @IsOptional()
  altoPapel?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  margenSuperior?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  margenInferior?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  margenIzquierdo?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  margenDerecho?: number;

  @IsString()
  @IsOptional()
  fuente?: string;

  @IsNumber()
  @Min(1)
  @IsOptional()
  tamanoFuente?: number;

  @IsBoolean()
  @IsOptional()
  cortarAutomatico?: boolean;

  @IsBoolean()
  @IsOptional()
  abrirCajon?: boolean;

  @IsString()
  @IsOptional()
  plantilla?: string;

  @IsObject()
  @IsOptional()
  configuracion?: Record<string, any>;
}
