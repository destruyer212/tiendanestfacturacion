import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
} from 'class-validator';
import { EstadoCompra, TipoDocumentoCompra } from '../entities/compra.entity';

export class CreateCompraDto {
  @IsInt()
  @IsPositive()
  proveedorId: number;

  @IsOptional()
  @IsInt()
  @IsPositive()
  ordenId?: number;

  @IsString()
  @IsNotEmpty()
  numeroDocumento: string;

  @IsEnum(TipoDocumentoCompra)
  tipoDocumento: TipoDocumentoCompra;

  @IsDateString()
  fechaEmision: string;

  @IsNumber()
  @IsPositive()
  subtotal: number;

  @IsNumber()
  @IsPositive()
  impuesto: number;

  @IsNumber()
  @IsPositive()
  total: number;

  @IsOptional()
  @IsEnum(EstadoCompra)
  estado?: EstadoCompra;
}

