import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { CajaService } from './caja.service';
import { AbrirCajaDto } from './dto/abrir-caja.dto';
import { CerrarCajaDto } from './dto/cerrar-caja.dto';
import { RegistrarMovimientoDto } from './dto/registrar-movimiento.dto';
import { OrigenMovimientoCaja } from './entities/caja-movimiento.entity';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('caja')
@UseGuards(JwtAuthGuard)
export class CajaController {
  constructor(private readonly cajaService: CajaService) {}

  @Get('estado')
  getEstado() {
    return this.cajaService.getAperturaActiva();
  }

  @Get('historial')
  getHistorial() {
    return this.cajaService.getHistorial();
  }

  @Get('movimientos')
  getMovimientos(
    @Query('fechaInicio') fechaInicio?: string,
    @Query('fechaFin') fechaFin?: string,
    @Query('cajaAperturaId') cajaAperturaId?: string,
  ) {
    const fechaInicioDate = fechaInicio ? new Date(`${fechaInicio}T00:00:00.000`) : undefined;
    const fechaFinDate = fechaFin ? new Date(`${fechaFin}T23:59:59.999`) : undefined;
    return this.cajaService.getMovimientos(
      fechaInicioDate,
      fechaFinDate,
      cajaAperturaId ? Number(cajaAperturaId) : undefined,
    );
  }

  @Post('abrir')
  abrir(@Body() dto: AbrirCajaDto, @CurrentUser() user?: any) {
    return this.cajaService.abrirCaja(dto, user?.userId);
  }

  @Post('cerrar')
  cerrar(@Body() dto: CerrarCajaDto, @CurrentUser() user?: any) {
    return this.cajaService.cerrarCaja(dto, user?.userId);
  }

  @Post('movimientos')
  registrarMovimiento(@Body() dto: RegistrarMovimientoDto, @CurrentUser() user?: any) {
    return this.cajaService.registrarMovimiento({
      tipo: dto.tipo,
      metodoPago: dto.metodoPago,
      monto: dto.monto,
      referencia: dto.referencia,
      origen: dto.origen || OrigenMovimientoCaja.AJUSTE,
      usuarioId: user?.userId,
      usuarioNombre: user?.nombre,
    });
  }

  @Get('arqueo')
  getArqueo(@Query('cajaAperturaId') cajaAperturaId?: string) {
    return this.cajaService.getArqueo(cajaAperturaId ? Number(cajaAperturaId) : undefined);
  }
}
