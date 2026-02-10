import { IsNotEmpty, IsOptional, IsString, Matches, MinLength } from 'class-validator';

export class CreateSecretoDto {
  @IsString()
  @IsNotEmpty()
  key: string;

  @IsString()
  @IsNotEmpty()
  label: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(16, { message: 'Token debe tener al menos 16 caracteres' })
  @Matches(/^[A-Za-z0-9._~+/=-]+$/, { message: 'Token contiene caracteres inválidos' })
  token: string;
}
