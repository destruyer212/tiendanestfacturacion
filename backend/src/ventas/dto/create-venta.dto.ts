import {
  IsString,
  IsOptional,
  IsNumber,
  IsArray,
  ValidateNested,
  IsPositive,
  Min,
  IsIn,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PagoVentaDto } from './pago-venta.dto';

export class CreateDetalleVentaDto {
  @IsNumber()
  @IsPositive()
  productoId: number;

  @IsNumber()
  @IsPositive()
  @Min(1)
  cantidad: number;

  @IsNumber()
  @IsPositive()
  precioUnitario: number;
}

export class CreateVentaDto {
  @IsNumber()
  @IsOptional()
  clienteId?: number;

  @IsString()
  @IsOptional()
  @IsIn(['BOLETA', 'FACTURA', 'BOLETA_SIMPLE'])
  tipoComprobante?: 'BOLETA' | 'FACTURA' | 'BOLETA_SIMPLE';

  @IsString()
  @IsOptional()
  @IsIn(['EFECTIVO', 'TARJETA', 'TRANSFERENCIA', 'CHEQUE', 'YAPE', 'PLIN'])
  metodoPago?: string; // Mantener para compatibilidad

  @IsString()
  @IsOptional()
  observaciones?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateDetalleVentaDto)
  detalles: CreateDetalleVentaDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PagoVentaDto)
  @IsOptional()
  pagos?: PagoVentaDto[]; // Pagos múltiples
}
