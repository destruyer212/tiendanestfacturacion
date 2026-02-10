import { IsString, IsNumber, IsBoolean, IsOptional, Min, Max } from 'class-validator';

export class CreateImpuestoDto {
  @IsString()
  nombre: string;

  @IsString()
  codigo: string;

  @IsNumber()
  @Min(0)
  @Max(100)
  porcentaje: number;

  @IsBoolean()
  @IsOptional()
  activo?: boolean;

  @IsString()
  @IsOptional()
  descripcion?: string;

  @IsBoolean()
  @IsOptional()
  aplicaPorDefecto?: boolean;
}
