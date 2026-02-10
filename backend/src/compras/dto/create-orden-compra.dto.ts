import {
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  ValidateNested,
  ValidateIf,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import { EstadoOrdenCompra } from '../entities/orden-compra.entity';

class DetalleOrdenDto {
  @IsInt()
  @IsPositive()
  productoId: number;

  @IsInt()
  @IsPositive()
  @Min(1)
  cantidad: number;

  @IsNumber()
  @IsPositive()
  @Min(0.01)
  precioUnitario: number;

  @IsOptional()
  @IsInt()
  @IsPositive()
  @Min(1)
  @Max(999999)
  @ValidateIf((o) => o.unidadesPorPaquete != null)
  cantidadPaquetes?: number;

  @IsOptional()
  @IsInt()
  @IsPositive()
  @Min(1)
  @Max(999999)
  @ValidateIf((o) => o.cantidadPaquetes != null)
  unidadesPorPaquete?: number;
}

export class CreateOrdenCompraDto {
  @IsInt()
  @IsPositive()
  proveedorId: number;

  @IsOptional()
  @IsString()
  observaciones?: string;

  @IsOptional()
  @IsEnum(EstadoOrdenCompra)
  estado?: EstadoOrdenCompra;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DetalleOrdenDto)
  detalles: DetalleOrdenDto[];
}

