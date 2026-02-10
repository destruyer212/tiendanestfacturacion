import { IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CerrarCajaDto {
  @IsNumber()
  @Min(0)
  montoFinal: number;

  @IsString()
  @IsOptional()
  observaciones?: string;
}
