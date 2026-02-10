import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseIntPipe,
  Query,
  Request,
} from '@nestjs/common';
import { ProductosService } from './productos.service';
import { CreateProductoDto } from './dto/create-producto.dto';
import { UpdateProductoDto } from './dto/update-producto.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('productos')
export class ProductosController {
  constructor(private readonly productosService: ProductosService) {}

  @Post()
  create(@Body() createProductoDto: CreateProductoDto, @CurrentUser() user: any, @Request() req: any) {
    const ipAddress = req.ip || req.connection?.remoteAddress || 'unknown';
    const userAgent = req.headers['user-agent'] || 'unknown';
    return this.productosService.create(
      createProductoDto,
      user?.userId,
      user?.username,
      ipAddress,
      userAgent,
    );
  }

  @Get()
  findAll(@Query('includeInactivos') includeInactivos?: string) {
    const include = includeInactivos === 'true';
    return this.productosService.findAll(include);
  }

  @Get('codigo/:codigo')
  findByCodigo(@Param('codigo') codigo: string) {
    return this.productosService.findByCodigo(codigo);
  }

  @Get('barras/:codigoBarras')
  findByCodigoBarras(@Param('codigoBarras') codigoBarras: string) {
    return this.productosService.findByCodigoBarras(codigoBarras);
  }

  @Get('buscar/:codigo')
  buscarPorCodigo(@Param('codigo') codigo: string) {
    return this.productosService.buscarPorCodigo(codigo);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.productosService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateProductoDto: UpdateProductoDto,
    @CurrentUser() user: any,
    @Request() req: any,
  ) {
    const ipAddress = req.ip || req.connection?.remoteAddress || 'unknown';
    const userAgent = req.headers['user-agent'] || 'unknown';
    return this.productosService.update(
      id,
      updateProductoDto,
      user?.userId,
      user?.username,
      ipAddress,
      userAgent,
    );
  }

  @Patch(':id/toggle-activo')
  toggleActivo(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: any, @Request() req: any) {
    const ipAddress = req.ip || req.connection?.remoteAddress || 'unknown';
    const userAgent = req.headers['user-agent'] || 'unknown';
    return this.productosService.toggleActivo(
      id,
      user?.userId,
      user?.username,
      ipAddress,
      userAgent,
    );
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: any, @Request() req: any) {
    const ipAddress = req.ip || req.connection?.remoteAddress || 'unknown';
    const userAgent = req.headers['user-agent'] || 'unknown';
    return this.productosService.remove(
      id,
      user?.userId,
      user?.username,
      ipAddress,
      userAgent,
    );
  }
}
