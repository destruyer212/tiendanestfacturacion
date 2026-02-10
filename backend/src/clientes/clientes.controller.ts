import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseIntPipe,
  Request,
  Query,
} from '@nestjs/common';
import { ClientesService } from './clientes.service';
import { CreateClienteDto } from './dto/create-cliente.dto';
import { UpdateClienteDto } from './dto/update-cliente.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('clientes')
export class ClientesController {
  constructor(private readonly clientesService: ClientesService) {}

  @Post()
  create(@Body() createClienteDto: CreateClienteDto, @CurrentUser() user: any, @Request() req: any) {
    const ipAddress = req.ip || req.connection?.remoteAddress || 'unknown';
    const userAgent = req.headers['user-agent'] || 'unknown';
    return this.clientesService.create(createClienteDto, user?.userId, user?.username, ipAddress, userAgent);
  }

  @Get()
  findAll(@Query('includeInactivos') includeInactivos?: string) {
    const include = includeInactivos === 'true';
    return this.clientesService.findAll(include);
  }

  @Get('lookup')
  lookup(@Query('dni') dni?: string, @Query('ruc') ruc?: string) {
    return this.clientesService.lookupCliente({ dni, ruc });
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.clientesService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateClienteDto: UpdateClienteDto,
    @CurrentUser() user: any,
    @Request() req: any,
  ) {
    const ipAddress = req.ip || req.connection?.remoteAddress || 'unknown';
    const userAgent = req.headers['user-agent'] || 'unknown';
    return this.clientesService.update(id, updateClienteDto, user?.userId, user?.username, ipAddress, userAgent);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: any, @Request() req: any) {
    const ipAddress = req.ip || req.connection?.remoteAddress || 'unknown';
    const userAgent = req.headers['user-agent'] || 'unknown';
    return this.clientesService.remove(id, user?.userId, user?.username, ipAddress, userAgent);
  }

  @Patch(':id/toggle-activo')
  toggleActivo(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: any, @Request() req: any) {
    const ipAddress = req.ip || req.connection?.remoteAddress || 'unknown';
    const userAgent = req.headers['user-agent'] || 'unknown';
    return this.clientesService.toggleActivo(id, user?.userId, user?.username, ipAddress, userAgent);
  }
}
