import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { AuditoriaService } from '../auditoria.service';
import { AccionAuditoria } from '../entities/auditoria-log.entity';

@Injectable()
export class AuditoriaInterceptor implements NestInterceptor {
  constructor(private readonly auditoriaService: AuditoriaService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const { method, url, body, params, query, user, ip, headers } = request;

    // Determinar acción basada en el método HTTP
    let accion: AccionAuditoria;
    switch (method) {
      case 'POST':
        accion = AccionAuditoria.CREATE;
        break;
      case 'PATCH':
      case 'PUT':
        accion = AccionAuditoria.UPDATE;
        break;
      case 'DELETE':
        accion = AccionAuditoria.DELETE;
        break;
      case 'GET':
        accion = AccionAuditoria.VIEW;
        break;
      default:
        accion = AccionAuditoria.OTHER;
    }

    // Extraer módulo de la URL
    const modulo = url.split('/')[2] || 'unknown';
    const entidadId = params?.id ? Number(params.id) : null;
    const entidad = modulo.slice(0, -1); // Remover 's' del final (ej: productos -> producto)

    return next.handle().pipe(
      tap((data) => {
        // Registrar acción exitosa
        this.auditoriaService.registrar(
          modulo,
          accion,
          user?.id,
          user?.nombre,
          entidad,
          entidadId,
          `${method} ${url}`,
          method === 'PATCH' || method === 'PUT' ? body : null,
          method === 'POST' || method === 'PATCH' || method === 'PUT' ? body : null,
          ip,
          headers['user-agent'],
          true,
        );
      }),
      catchError((error) => {
        // Registrar acción fallida
        this.auditoriaService.registrar(
          modulo,
          accion,
          user?.id,
          user?.nombre,
          entidad,
          entidadId,
          `${method} ${url} - Error: ${error.message}`,
          method === 'PATCH' || method === 'PUT' ? body : null,
          null,
          ip,
          headers['user-agent'],
          false,
          error.message,
        );
        throw error;
      }),
    );
  }
}
