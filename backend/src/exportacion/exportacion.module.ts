import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExportacionService } from './exportacion.service';
import { ExportacionController } from './exportacion.controller';
import { Producto } from '../productos/entities/producto.entity';
import { MovimientoInventario } from '../kardex/entities/movimiento-inventario.entity';
import { Cliente } from '../clientes/entities/cliente.entity';
import { Venta } from '../ventas/entities/venta.entity';
import { OrdenCompra } from '../compras/entities/orden-compra.entity';
import { AuditoriaLog } from '../auditoria/entities/auditoria-log.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Producto,
      MovimientoInventario,
      Cliente,
      Venta,
      OrdenCompra,
      AuditoriaLog,
    ]),
  ],
  controllers: [ExportacionController],
  providers: [ExportacionService],
  exports: [ExportacionService],
})
export class ExportacionModule {}
