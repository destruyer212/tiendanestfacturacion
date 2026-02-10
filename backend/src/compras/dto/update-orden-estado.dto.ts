import { IsEnum } from 'class-validator';
import { EstadoOrdenCompra } from '../entities/orden-compra.entity';

export class UpdateOrdenEstadoDto {
  @IsEnum(EstadoOrdenCompra)
  estado: EstadoOrdenCompra;
}

