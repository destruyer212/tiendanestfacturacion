import { Controller, Post, Body, Get, UseGuards, Request } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { Public } from './decorators/public.decorator';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Get('login')
  getLoginInfo() {
    return {
      message: 'Endpoint de login disponible',
      method: 'POST',
      endpoint: '/api/auth/login',
      note: 'Este endpoint solo acepta peticiones POST'
    };
  }

  @Public()
  @Get('test')
  test() {
    return {
      status: 'ok',
      message: 'Endpoint de autenticación funcionando correctamente',
      timestamp: new Date().toISOString()
    };
  }

  @Public()
  @Post('login')
  async login(@Body() loginDto: LoginDto, @Request() req) {
    try {
      const ipAddress = req.ip || req.connection?.remoteAddress || 'unknown';
      const userAgent = req.headers['user-agent'] || 'unknown';
      return await this.authService.login(loginDto, ipAddress, userAgent);
    } catch (error) {
      // Si hay un error de conexión a la base de datos, devolver un error más claro
      if (error.message && error.message.includes('ECONNREFUSED')) {
        throw new Error('No se pudo conectar a la base de datos. Verifica que MySQL esté corriendo.');
      }
      throw error;
    }
  }

  @Public()
  @Post('register')
  async register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('profile')
  getProfile(@Request() req) {
    return this.authService.validateUser(req.user.userId);
  }
}
