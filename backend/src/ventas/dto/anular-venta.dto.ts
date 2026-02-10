import { IsString, IsOptional, MaxLength, Matches } from 'class-validator';

export class AnularVentaDto {
  @IsString()
  @IsOptional()
  @MaxLength(500, { message: 'El motivo de anulación no puede exceder 500 caracteres' })
  motivo?: string;
}
