import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { UsuariosService } from '../../usuarios/usuarios.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    private usuariosService: UsuariosService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET', 'tu-secret-key-super-segura-cambiar-en-produccion'),
    });
  }

  async validate(payload: any) {
    const usuario = await this.usuariosService.findOne(payload.sub);
    if (!usuario || !usuario.activo) {
      throw new UnauthorizedException('Usuario no autorizado');
    }
    const nombreCompleto = usuario.apellido
      ? `${usuario.nombre} ${usuario.apellido}`.trim()
      : usuario.nombre;

    return {
      userId: usuario.id,
      username: usuario.username,
      nombre: nombreCompleto,
      rol: usuario.rol,
    };
  }
}
