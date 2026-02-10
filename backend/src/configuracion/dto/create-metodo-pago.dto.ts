import { IsString, IsEnum, IsBoolean, IsOptional, IsNumber, Min } from 'class-validator';
import { TipoMetodoPago } from '../entities/metodo-pago.entity';

export class CreateMetodoPagoDto {
  @IsString()
  nombre: string;

  @IsString()
  codigo: string;

  @IsEnum(TipoMetodoPago)
  tipo: TipoMetodoPago;

  @IsBoolean()
  @IsOptional()
  activo?: boolean;

  @IsBoolean()
  @IsOptional()
  requiereReferencia?: boolean;

  @IsBoolean()
  @IsOptional()
  permiteCambio?: boolean;

  @IsString()
  @IsOptional()
  descripcion?: string;

  @IsNumber()
  @Min(0)
  @IsOptional()
  orden?: number;
}
