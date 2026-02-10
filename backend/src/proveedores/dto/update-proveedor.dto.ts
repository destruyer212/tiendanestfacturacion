import { IsBoolean, IsEmail, IsOptional, IsString, Length } from 'class-validator';

export class UpdateProveedorDto {
  @IsOptional()
  @IsString()
  @Length(8, 20)
  ruc?: string;

  @IsOptional()
  @IsString()
  nombre?: string;

  @IsOptional()
  @IsString()
  contacto?: string;

  @IsOptional()
  @IsString()
  telefono?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  direccion?: string;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}
