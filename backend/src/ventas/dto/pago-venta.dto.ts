import { IsString, IsNumber, IsOptional, Min } from 'class-validator';

export class PagoVentaDto {
  @IsString()
  metodoPago: string;

  @IsNumber()
  @Min(0.01)
  monto: number;

  @IsString()
  @IsOptional()
  referencia?: string | null;
}
