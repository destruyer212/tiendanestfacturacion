import {
  IsNumber,
  IsEnum,
  IsString,
  IsOptional,
  IsPositive,
  Min,
} from 'class-validator';
import {
  MotivoMovimiento,
  TipoMovimiento,
} from '../entities/movimiento-inventario.entity';

export class CreateMovimientoDto {
  @IsNumber()
  @IsPositive()
  productoId: number;

  @IsEnum(TipoMovimiento)
  tipo: TipoMovimiento;

  @IsNumber()
  @IsPositive()
  @Min(1)
  cantidad: number;

  @IsNumber()
  @IsOptional()
  @IsPositive()
  precioUnitario?: number;

  @IsEnum(MotivoMovimiento)
  @IsOptional()
  motivo?: MotivoMovimiento;

  @IsString()
  @IsOptional()
  referencia?: string;
}
