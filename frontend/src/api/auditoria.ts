import { apiRequest } from './client';

export type AccionAuditoria = 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'LOGOUT' | 'VIEW' | 'EXPORT' | 'IMPORT' | 'APPROVE' | 'REJECT' | 'OTHER';

export type AuditoriaLog = {
  id: number;
  usuarioId?: number | null;
  usuarioNombre?: string | null;
  modulo: string;
  accion: AccionAuditoria;
  entidad?: string | null;
  entidadId?: number | null;
  descripcion?: string | null;
  datosAnteriores?: Record<string, any> | null;
  datosNuevos?: Record<string, any> | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  exito: boolean;
  mensajeError?: string | null;
  createdAt: string;
};

export type ResumenAuditoria = {
  total: number;
  exitosos: number;
  fallidos: number;
  porModulo: Array<{ modulo: string; total: number }>;
  porAccion: Array<{ accion: string; total: number }>;
};

export const auditoriaApi = {
  getAll: () => apiRequest<AuditoriaLog[]>('/auditoria'),
  getResumen: () => apiRequest<ResumenAuditoria>('/auditoria/resumen'),
  getByUsuario: (usuarioId: number) => apiRequest<AuditoriaLog[]>(`/auditoria/usuario/${usuarioId}`),
  getByModulo: (modulo: string) => apiRequest<AuditoriaLog[]>(`/auditoria/modulo/${modulo}`),
  getByEntidad: (entidad: string, entidadId: number) =>
    apiRequest<AuditoriaLog[]>(`/auditoria/entidad/${entidad}/${entidadId}`),
  getByAccion: (accion: AccionAuditoria) => apiRequest<AuditoriaLog[]>(`/auditoria/accion/${accion}`),
  getByFecha: (fechaInicio: string, fechaFin: string) =>
    apiRequest<AuditoriaLog[]>(`/auditoria/fecha?fechaInicio=${fechaInicio}&fechaFin=${fechaFin}`),
  getById: (id: number) => apiRequest<AuditoriaLog>(`/auditoria/${id}`),
};
