import { IsNumber, IsOptional, IsPositive, IsString } from 'class-validator';

export class AbrirCajaDto {
  @IsNumber()
  @IsPositive()
  montoInicial: number;

  @IsNumber()
  @IsOptional()
  usuarioId?: number;

  @IsString()
  @IsOptional()
  observaciones?: string;
}
