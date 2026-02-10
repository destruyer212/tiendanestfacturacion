import { useEffect, useState, useMemo } from 'react';
import ToastStack from '../components/ToastStack';
import { useToasts } from '../hooks/useToasts';
import { auditoriaApi, type AuditoriaLog, type ResumenAuditoria, type AccionAuditoria } from '../api/auditoria';
import { exportacionApi } from '../api/exportacion';

export default function AuditoriaPage() {
  const { toasts, showToast } = useToasts();
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState<AuditoriaLog[]>([]);
  const [resumen, setResumen] = useState<ResumenAuditoria | null>(null);
  
  // Filtros
  const [filtroModulo, setFiltroModulo] = useState('');
  const [filtroAccion, setFiltroAccion] = useState<AccionAuditoria | ''>('');
  const [filtroExito, setFiltroExito] = useState<boolean | ''>('');
  const [filtroFechaInicio, setFiltroFechaInicio] = useState('');
  const [filtroFechaFin, setFiltroFechaFin] = useState('');

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    setLoading(true);
    try {
      const [logsData, resumenData] = await Promise.all([
        auditoriaApi.getAll(),
        auditoriaApi.getResumen(),
      ]);
      setLogs(logsData);
      setResumen(resumenData);
    } catch (error: any) {
      showToast(`Error al cargar datos: ${error?.message ?? ''}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const logsFiltrados = useMemo(() => {
    let filtered = [...logs];

    if (filtroModulo) {
      filtered = filtered.filter((log) => log.modulo.toLowerCase().includes(filtroModulo.toLowerCase()));
    }

    if (filtroAccion) {
      filtered = filtered.filter((log) => log.accion === filtroAccion);
    }

    if (filtroExito !== '') {
      filtered = filtered.filter((log) => log.exito === filtroExito);
    }

    if (filtroFechaInicio) {
      const fechaInicio = new Date(filtroFechaInicio);
      filtered = filtered.filter((log) => new Date(log.createdAt) >= fechaInicio);
    }

    if (filtroFechaFin) {
      const fechaFin = new Date(filtroFechaFin);
      fechaFin.setHours(23, 59, 59, 999);
      filtered = filtered.filter((log) => new Date(log.createdAt) <= fechaFin);
    }

    return filtered;
  }, [logs, filtroModulo, filtroAccion, filtroExito, filtroFechaInicio, filtroFechaFin]);

  const getBadgeClass = (accion: AccionAuditoria) => {
    const clases: Record<string, string> = {
      CREATE: 'badge-success',
      UPDATE: 'badge-info',
      DELETE: 'badge-danger',
      LOGIN: 'badge-primary',
      LOGOUT: 'badge-secondary',
      VIEW: 'badge-warning',
      EXPORT: 'badge-info',
      IMPORT: 'badge-info',
      APPROVE: 'badge-success',
      REJECT: 'badge-danger',
    };
    return clases[accion] || 'badge-secondary';
  };

  const formatFecha = (fecha: string) => {
    return new Date(fecha).toLocaleString('es-ES', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const exportarAuditoria = async () => {
    try {
      showToast('Generando archivo Excel...', 'info');
      const filtros = {
        fechaInicio: filtroFechaInicio || undefined,
        fechaFin: filtroFechaFin || undefined,
        modulo: filtroModulo || undefined,
        accion: filtroAccion || undefined,
        exito: filtroExito !== '' ? (filtroExito === true) : undefined,
      };
      await exportacionApi.exportarAuditoria(filtros);
      showToast('✅ Auditoría exportada exitosamente a Excel', 'success');
    } catch (error: any) {
      console.error('Error al exportar auditoría:', error);
      showToast(`❌ Error: ${error?.message ?? 'Error al exportar auditoría'}`, 'error');
    }
  };

  return (
    <section className="space-y-6">
      <div className="card flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="section-title">📋 Auditoría y Logs</h2>
          <p className="text-sm text-muted">Registro completo de todas las acciones del sistema</p>
        </div>
        <button className="btn btn-secondary" onClick={exportarAuditoria}>
          📥 Exportar Excel
        </button>
      </div>

      {/* Resumen */}
      {resumen && (
        <div className="grid gap-4 md:grid-cols-4">
          <div className="card bg-surface p-4">
            <div className="text-sm text-muted">Total de Acciones</div>
            <div className="text-2xl font-bold text-primary">{resumen.total}</div>
          </div>
          <div className="card bg-surface p-4">
            <div className="text-sm text-muted">Exitosas</div>
            <div className="text-2xl font-bold text-success">{resumen.exitosos}</div>
          </div>
          <div className="card bg-surface p-4">
            <div className="text-sm text-muted">Fallidas</div>
            <div className="text-2xl font-bold text-danger">{resumen.fallidos}</div>
          </div>
          <div className="card bg-surface p-4">
            <div className="text-sm text-muted">Tasa de Éxito</div>
            <div className="text-2xl font-bold text-info">
              {resumen.total > 0 ? ((resumen.exitosos / resumen.total) * 100).toFixed(1) : 0}%
            </div>
          </div>
        </div>
      )}

      {/* Filtros */}
      <div className="card">
        <h3 className="text-lg font-semibold text-ink mb-4">🔍 Filtros</h3>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="text-sm font-semibold text-ink">Módulo</label>
            <input
              className="input-field"
              value={filtroModulo}
              onChange={(e) => setFiltroModulo(e.target.value)}
              placeholder="Buscar módulo..."
            />
          </div>
          <div>
            <label className="text-sm font-semibold text-ink">Acción</label>
            <select
              className="select-field"
              value={filtroAccion}
              onChange={(e) => setFiltroAccion(e.target.value as AccionAuditoria | '')}
            >
              <option value="">Todas</option>
              <option value="CREATE">Crear</option>
              <option value="UPDATE">Actualizar</option>
              <option value="DELETE">Eliminar</option>
              <option value="LOGIN">Login</option>
              <option value="LOGOUT">Logout</option>
              <option value="VIEW">Ver</option>
              <option value="EXPORT">Exportar</option>
              <option value="IMPORT">Importar</option>
              <option value="APPROVE">Aprobar</option>
              <option value="REJECT">Rechazar</option>
            </select>
          </div>
          <div>
            <label className="text-sm font-semibold text-ink">Estado</label>
            <select
              className="select-field"
              value={filtroExito === '' ? '' : filtroExito ? 'true' : 'false'}
              onChange={(e) => setFiltroExito(e.target.value === '' ? '' : e.target.value === 'true')}
            >
              <option value="">Todos</option>
              <option value="true">Exitosos</option>
              <option value="false">Fallidos</option>
            </select>
          </div>
          <div>
            <label className="text-sm font-semibold text-ink">Fecha Inicio</label>
            <input
              type="date"
              className="input-field"
              value={filtroFechaInicio}
              onChange={(e) => setFiltroFechaInicio(e.target.value)}
            />
          </div>
          <div>
            <label className="text-sm font-semibold text-ink">Fecha Fin</label>
            <input
              type="date"
              className="input-field"
              value={filtroFechaFin}
              onChange={(e) => setFiltroFechaFin(e.target.value)}
            />
          </div>
        </div>
        <div className="mt-4">
          <button className="btn btn-secondary" onClick={() => {
            setFiltroModulo('');
            setFiltroAccion('');
            setFiltroExito('');
            setFiltroFechaInicio('');
            setFiltroFechaFin('');
          }}>
            🔄 Limpiar Filtros
          </button>
        </div>
      </div>

      {/* Tabla de Logs */}
      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-ink">📋 Registro de Actividades</h3>
          <div className="text-sm text-muted">
            Mostrando {logsFiltrados.length} de {logs.length} registros
          </div>
        </div>
        {loading ? (
          <div className="py-8 text-center text-muted">Cargando...</div>
        ) : logsFiltrados.length === 0 ? (
          <div className="py-8 text-center text-muted">No hay registros</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-surface">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Fecha/Hora</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Usuario</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Módulo</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Acción</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Entidad</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Descripción</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Estado</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {logsFiltrados.map((log) => (
                  <tr key={log.id} className="hover:bg-surface">
                    <td className="px-4 py-3 text-sm">{formatFecha(log.createdAt)}</td>
                    <td className="px-4 py-3">
                      {log.usuarioNombre || log.usuarioId ? (
                        <div>
                          <div className="font-semibold">{log.usuarioNombre || `Usuario #${log.usuarioId}`}</div>
                          {log.usuarioId && <div className="text-xs text-muted">ID: {log.usuarioId}</div>}
                        </div>
                      ) : (
                        <span className="text-muted">Sistema</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="badge badge-info">{log.modulo}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`badge ${getBadgeClass(log.accion)}`}>{log.accion}</span>
                    </td>
                    <td className="px-4 py-3">
                      {log.entidad ? (
                        <div>
                          <div className="font-semibold">{log.entidad}</div>
                          {log.entidadId && <div className="text-xs text-muted">ID: {log.entidadId}</div>}
                        </div>
                      ) : (
                        <span className="text-muted">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm max-w-xs truncate" title={log.descripcion || ''}>
                      {log.descripcion || '-'}
                    </td>
                    <td className="px-4 py-3">
                      {log.exito ? (
                        <span className="badge badge-success">✓ Exitoso</span>
                      ) : (
                        <div>
                          <span className="badge badge-danger">✗ Fallido</span>
                          {log.mensajeError && (
                            <div className="text-xs text-danger mt-1" title={log.mensajeError}>
                              {log.mensajeError.substring(0, 50)}...
                            </div>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">{log.ipAddress || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ToastStack toasts={toasts} />
    </section>
  );
}
