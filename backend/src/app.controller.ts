import { Controller, Get } from '@nestjs/common';
import { Public } from './auth/decorators/public.decorator';

@Controller()
export class AppController {
  @Public()
  @Get()
  getHello(): object {
    return {
      message: 'Bienvenido al Sistema POS de Tienda',
      version: '1.0.0',
      endpoints: {
        productos: '/api/productos',
        clientes: '/api/clientes',
        ventas: '/api/ventas',
        categorias: '/api/categorias',
      },
    };
  }

  @Public()
  @Get('health')
  healthCheck(): object {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      message: 'Servidor funcionando correctamente',
    };
  }
}
