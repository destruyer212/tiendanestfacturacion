import {
  Controller,
  Get,
  Param,
  Query,
  ParseIntPipe,
} from '@nestjs/common';
import { InventarioService } from './inventario.service';

@Controller('inventario')
export class InventarioController {
  constructor(private readonly inventarioService: InventarioService) {}

  @Get()
  getInventarioCompleto(@Query('limite') limite?: string) {
    if (limite) {
      return this.inventarioService.getProductosBajoStock(parseInt(limite));
    }
    return this.inventarioService.getInventarioCompleto();
  }

  @Get('categoria/:categoriaId')
  getInventarioPorCategoria(@Param('categoriaId', ParseIntPipe) categoriaId: number) {
    return this.inventarioService.getInventarioPorCategoria(categoriaId);
  }

  @Get('bajo-stock')
  getProductosBajoStock(@Query('limite') limite?: string) {
    return this.inventarioService.getProductosBajoStock(
      limite ? parseInt(limite) : 10,
    );
  }

  @Get('sin-stock')
  getProductosSinStock() {
    return this.inventarioService.getProductosSinStock();
  }

  @Get('rango-stock')
  getProductosPorRangoStock(
    @Query('min') min: string,
    @Query('max') max: string,
  ) {
    return this.inventarioService.getProductosPorRangoStock(
      parseInt(min),
      parseInt(max),
    );
  }

  @Get('mas-vendidos')
  getProductosMasVendidos(@Query('limite') limite?: string) {
    return this.inventarioService.getProductosMasVendidos(
      limite ? parseInt(limite) : 10,
    );
  }
}
