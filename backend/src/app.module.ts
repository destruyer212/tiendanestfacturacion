import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProductosModule } from './productos/productos.module';
import { ClientesModule } from './clientes/clientes.module';
import { VentasModule } from './ventas/ventas.module';
import { CategoriasModule } from './categorias/categorias.module';
import { InventarioModule } from './inventario/inventario.module';
import { KardexModule } from './kardex/kardex.module';
import { CajaModule } from './caja/caja.module';
import { UsuariosModule } from './usuarios/usuarios.module';
import { AuthModule } from './auth/auth.module';
import { ReportesModule } from './reportes/reportes.module';
import { ProveedoresModule } from './proveedores/proveedores.module';
import { ComprasModule } from './compras/compras.module';
import { ConfiguracionModule } from './configuracion/configuracion.module';
import { AuditoriaModule } from './auditoria/auditoria.module';
import { ExportacionModule } from './exportacion/exportacion.module';
import { AppController } from './app.controller';
import { APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => {
        const host = configService.get('DB_HOST', 'localhost');
        const port = configService.get<number>('DB_PORT', 3306);
        const username = configService.get('DB_USERNAME', 'root');
        const password = configService.get('DB_PASSWORD', '');
        const database = configService.get('DB_DATABASE', 'tienda_pos');
        
        console.log('🔌 Intentando conectar a MySQL:', {
          host,
          port,
          database,
          username,
          password: password ? '***' : '(vacía)',
        });
        
        // Verificar que la contraseña no esté vacía
        if (!password) {
          console.error('❌ ERROR: DB_PASSWORD está vacía en el archivo .env');
          console.error('   Verifica que el archivo .env tenga: DB_PASSWORD=root');
        }
        
        return {
          type: 'mysql' as const,
          host,
          port,
          username,
          password,
          database,
          entities: [__dirname + '/**/*.entity{.ts,.js}'],
          synchronize: false, // Desactivar sincronización automática (ya tenemos las tablas)
          autoLoadEntities: true,
          logging: ['error', 'warn', 'migration'], // Mostrar errores y advertencias
          connectTimeout: 10000, // 10 segundos timeout
          extra: {
            connectionLimit: 10,
          },
        };
      },
      inject: [ConfigService],
    }),
    ProductosModule,
    ClientesModule,
    VentasModule,
    CategoriasModule,
    InventarioModule,
    KardexModule,
    CajaModule,
    UsuariosModule,
    AuthModule,
    ReportesModule,
    ProveedoresModule,
    ComprasModule,
    ConfiguracionModule,
    AuditoriaModule,
    ExportacionModule,
  ],
  controllers: [AppController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule {}
