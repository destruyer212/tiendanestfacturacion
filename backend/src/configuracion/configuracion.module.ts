import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfiguracionImpuesto } from './entities/configuracion-impuesto.entity';
import { MetodoPago } from './entities/metodo-pago.entity';
import { ConfiguracionImpresora } from './entities/configuracion-impresora.entity';
import { ConfiguracionSecreta } from './entities/configuracion-secreta.entity';
import { ConfiguracionService } from './configuracion.service';
import { ConfiguracionController } from './configuracion.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ConfiguracionImpuesto,
      MetodoPago,
      ConfiguracionImpresora,
      ConfiguracionSecreta,
    ]),
  ],
  controllers: [ConfiguracionController],
  providers: [ConfiguracionService],
  exports: [ConfiguracionService],
})
export class ConfiguracionModule {}
