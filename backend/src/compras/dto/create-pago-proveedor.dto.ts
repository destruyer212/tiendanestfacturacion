import {
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
} from 'class-validator';

export class CreatePagoProveedorDto {
  @IsInt()
  @IsPositive()
  proveedorId: number;

  @IsOptional()
  @IsInt()
  @IsPositive()
  compraId?: number;

  @IsOptional()
  @IsDateString()
  fecha?: string;

  @IsNumber()
  @IsPositive()
  monto: number;

  @IsString()
  @IsNotEmpty()
  metodoPago: string;

  @IsOptional()
  @IsString()
  referencia?: string;

  @IsOptional()
  @IsString()
  observaciones?: string;
}

