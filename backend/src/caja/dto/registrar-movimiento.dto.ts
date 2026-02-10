import { IsEnum, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { TipoMovimientoCaja, OrigenMovimientoCaja } from '../entities/caja-movimiento.entity';

export class RegistrarMovimientoDto {
  @IsEnum(TipoMovimientoCaja)
  tipo: TipoMovimientoCaja;

  @IsString()
  metodoPago: string;

  @IsNumber()
  @Min(0.01)
  monto: number;

  @IsOptional()
  @IsString()
  referencia?: string;

  @IsOptional()
  @IsString()
  concepto?: string;

  @IsOptional()
  @IsEnum(OrigenMovimientoCaja)
  origen?: OrigenMovimientoCaja;
}
