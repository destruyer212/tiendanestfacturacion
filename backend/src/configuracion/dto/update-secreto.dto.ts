import { IsOptional, IsString, Matches, MinLength } from 'class-validator';

export class UpdateSecretoDto {
  @IsString()
  @IsOptional()
  label?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  @MinLength(16, { message: 'Token debe tener al menos 16 caracteres' })
  @Matches(/^[A-Za-z0-9._~+/=-]+$/, { message: 'Token contiene caracteres inválidos' })
  token?: string;
}
