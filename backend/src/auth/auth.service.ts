import { Injectable, UnauthorizedException, Inject, forwardRef } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsuariosService } from '../usuarios/usuarios.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { RolUsuario } from '../usuarios/entities/usuario.entity';
import { AuditoriaService } from '../auditoria/auditoria.service';
import { AccionAuditoria } from '../auditoria/entities/auditoria-log.entity';

@Injectable()
export class AuthService {
  constructor(
    private usuariosService: UsuariosService,
    private jwtService: JwtService,
    @Inject(forwardRef(() => AuditoriaService))
    private auditoriaService: AuditoriaService,
  ) {}

  async login(loginDto: LoginDto, ipAddress?: string, userAgent?: string) {
    try {
      console.log('🔐 Intentando login para usuario:', loginDto.username);
      
      // Agregar timeout a la consulta de base de datos
      const usuario = await Promise.race([
        this.usuariosService.findByUsername(loginDto.username),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Timeout: La consulta a la base de datos tardó demasiado')), 10000)
        )
      ]) as any;

      if (!usuario) {
        throw new UnauthorizedException('Credenciales inválidas');
      }

      if (!usuario.activo) {
        throw new UnauthorizedException('Usuario inactivo');
      }

      const isPasswordValid = await this.usuariosService.validatePassword(
        loginDto.password,
        usuario.password,
      );

      if (!isPasswordValid) {
        // Registrar intento de login fallido
        try {
          await this.auditoriaService.registrar(
            'auth',
            AccionAuditoria.LOGIN,
            null,
            loginDto.username,
            'Usuario',
            null,
            `Intento de login fallido: ${loginDto.username}`,
            null,
            null,
            ipAddress,
            userAgent,
            false,
            'Credenciales inválidas',
          );
        } catch (auditError) {
          console.error('Error al registrar en auditoría:', auditError);
        }
        throw new UnauthorizedException('Credenciales inválidas');
      }

      const payload = {
        sub: usuario.id,
        username: usuario.username,
        rol: usuario.rol,
      };

      console.log('✅ Login exitoso para usuario:', loginDto.username);
      
      // Registrar login exitoso en auditoría
      try {
        await this.auditoriaService.registrar(
          'auth',
          AccionAuditoria.LOGIN,
          usuario.id,
          `${usuario.nombre} ${usuario.apellido}`.trim(),
          'Usuario',
          usuario.id,
          `Login exitoso: ${usuario.username}`,
          null,
          null,
          ipAddress,
          userAgent,
          true,
        );
      } catch (auditError) {
        console.error('Error al registrar en auditoría:', auditError);
        // No fallar el login si falla la auditoría
      }
      
      return {
        access_token: this.jwtService.sign(payload),
        user: {
          id: usuario.id,
          username: usuario.username,
          email: usuario.email,
          nombre: usuario.nombre,
          apellido: usuario.apellido,
          rol: usuario.rol,
        },
      };
    } catch (error) {
      console.error('❌ Error en login:', error.message, error.code);
      
      // Si es un error de conexión a la base de datos, lanzar un error más claro
      if (error.code === 'ECONNREFUSED' || 
          error.message?.includes('connect') || 
          error.message?.includes('Timeout') ||
          error.message?.includes('ETIMEDOUT')) {
        throw new UnauthorizedException('Error de conexión a la base de datos. Verifica que MySQL esté corriendo y conectado.');
      }
      throw error;
    }
  }

  async register(registerDto: RegisterDto) {
    const usuario = await this.usuariosService.create({
      ...registerDto,
      rol: RolUsuario.CAJERO, // Por defecto es cajero
    });

    // Eliminar password de la respuesta
    const { password, ...result } = usuario;
    return result;
  }

  async validateUser(userId: number) {
    const usuario = await this.usuariosService.findOne(userId);
    if (!usuario || !usuario.activo) {
      throw new UnauthorizedException('Usuario no válido');
    }
    const { password, ...result } = usuario;
    return result;
  }
}
