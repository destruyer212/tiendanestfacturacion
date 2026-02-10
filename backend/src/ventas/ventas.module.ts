import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VentasService } from './ventas.service';
import { VentasController } from './ventas.controller';
import { Venta } from './entities/venta.entity';
import { DetalleVenta } from './entities/detalle-venta.entity';
import { PagoVenta } from './entities/pago-venta.entity';
import { ProductosModule } from '../productos/productos.module';
import { KardexModule } from '../kardex/kardex.module';
import { ConfiguracionModule } from '../configuracion/configuracion.module';
import { CajaModule } from '../caja/caja.module';
import { AuditoriaModule } from '../auditoria/auditoria.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Venta, DetalleVenta, PagoVenta]),
    ProductosModule,
    KardexModule,
    ConfiguracionModule,
    CajaModule,
    AuditoriaModule,
  ],
  controllers: [VentasController],
  providers: [VentasService],
  exports: [VentasService],
})
export class VentasModule {}
