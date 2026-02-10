import { FormEvent, useEffect, useMemo, useState } from 'react';
import ToastStack from '../components/ToastStack';
import { useToasts } from '../hooks/useToasts';
import { proveedoresApi, type Proveedor } from '../api/proveedores';
import { comprasApi, type EstadoCuentaProveedor } from '../api/compras';
import { apiRequest } from '../api/client';

type ProveedorEstado = 'activo' | 'inactivo';

export default function ProveedoresPage() {
  const { toasts, showToast } = useToasts();
  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  const [loading, setLoading] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [estado, setEstado] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [proveedorEditando, setProveedorEditando] = useState<Proveedor | null>(null);
  const [estadoCuentaModal, setEstadoCuentaModal] = useState<{
    open: boolean;
    proveedorId: number | null;
    data: EstadoCuentaProveedor | null;
    loading: boolean;
  }>({
    open: false,
    proveedorId: null,
    data: null,
    loading: false,
  });
  const [formData, setFormData] = useState({
    ruc: '',
    nombre: '',
    contacto: '',
    telefono: '',
    email: '',
    direccion: '',
  });

  const toUpper = (value: string) => value.toUpperCase();
  const [rucLookupLoading, setRucLookupLoading] = useState(false);

  useEffect(() => {
    const cargar = async () => {
      try {
        setLoading(true);
        const data = await proveedoresApi.getAll();
        setProveedores(
          data.map((p) => ({
            ...p,
          })),
        );
      } catch (error: any) {
        console.error('Error al cargar proveedores:', error);
        showToast(`Error al cargar proveedores: ${error?.message ?? ''}`, 'error');
      } finally {
        setLoading(false);
      }
    };
    void cargar();
  }, [showToast]);

  const proveedoresFiltrados = useMemo(() => {
    let filtered = [...proveedores];
    const query = busqueda.trim().toLowerCase();

    if (query) {
      filtered = filtered.filter((proveedor) =>
        proveedor.nombre.toLowerCase().includes(query) ||
        proveedor.ruc.toLowerCase().includes(query) ||
        (proveedor.telefono?.includes(query) ?? false) ||
        (proveedor.email?.toLowerCase().includes(query) ?? false),
      );
    }

    if (estado) {
      filtered = filtered.filter((proveedor) => (proveedor.activo ? 'activo' : 'inactivo') === estado);
    }

    return filtered;
  }, [proveedores, busqueda, estado]);

  const resumen = useMemo(() => {
    const totalProveedores = proveedores.length;
    const proveedoresActivos = proveedores.filter((p) => p.activo).length;
    // De momento no tenemos compras por proveedor en backend; dejamos 0
    const comprasMes = 0;
    const montoCompras = 0;
    return { totalProveedores, proveedoresActivos, comprasMes, montoCompras };
  }, [proveedores]);

  const abrirModalNuevo = () => {
    setProveedorEditando(null);
    setFormData({
      ruc: '',
      nombre: '',
      contacto: '',
      telefono: '',
      email: '',
      direccion: '',
    });
    setModalOpen(true);
  };

  const editarProveedor = (proveedor: Proveedor) => {
    setProveedorEditando(proveedor);
    setFormData({
      ruc: proveedor.ruc,
      nombre: proveedor.nombre,
      contacto: proveedor.contacto || '',
      telefono: proveedor.telefono || '',
      email: proveedor.email || '',
      direccion: proveedor.direccion || '',
    });
    setModalOpen(true);
  };

  const verEstadoCuenta = async (proveedorId: number) => {
    setEstadoCuentaModal({ open: true, proveedorId, data: null, loading: true });
    try {
      const data = await comprasApi.estadoCuenta(proveedorId);
      setEstadoCuentaModal({ open: true, proveedorId, data, loading: false });
    } catch (error: any) {
      showToast(`Error al cargar estado de cuenta: ${error?.message ?? ''}`, 'error');
      setEstadoCuentaModal({ open: false, proveedorId: null, data: null, loading: false });
    }
  };

  const guardarProveedor = async (event: FormEvent) => {
    event.preventDefault();

    if (!formData.ruc.trim() || !formData.nombre.trim()) {
      showToast('Completa los campos obligatorios', 'error');
      return;
    }

    const normalizar = (value: string) => {
      const trimmed = value.trim();
      return trimmed ? trimmed.toUpperCase() : undefined;
    };

    try {
      if (proveedorEditando) {
        const actualizado = await proveedoresApi.update(proveedorEditando.id, {
          ruc: normalizar(formData.ruc),
          nombre: normalizar(formData.nombre),
          contacto: normalizar(formData.contacto),
          telefono: normalizar(formData.telefono),
          email: normalizar(formData.email),
          direccion: normalizar(formData.direccion),
          activo: proveedorEditando.activo,
        });
        setProveedores((prev) => prev.map((p) => (p.id === actualizado.id ? actualizado : p)));
        showToast('✅ Proveedor actualizado', 'success');
      } else {
        const creado = await proveedoresApi.create({
          ruc: normalizar(formData.ruc),
          nombre: normalizar(formData.nombre),
          contacto: normalizar(formData.contacto),
          telefono: normalizar(formData.telefono),
          email: normalizar(formData.email),
          direccion: normalizar(formData.direccion),
          activo: true,
        });
        setProveedores((prev) => [creado, ...prev]);
        showToast('✅ Proveedor creado', 'success');
      }
      setModalOpen(false);
    } catch (error: any) {
      console.error('Error al guardar proveedor:', error);
      showToast(`Error al guardar proveedor: ${error?.message ?? ''}`, 'error');
    }
  };

  const buscarRuc = async () => {
    const ruc = formData.ruc.replace(/\D/g, '');
    if (!ruc) {
      showToast('Ingresa un RUC para buscar', 'info');
      return;
    }
    setRucLookupLoading(true);
    try {
      const response = await apiRequest<{ source: string; cliente: any }>(
        `/clientes/lookup?ruc=${encodeURIComponent(ruc)}`,
      );
      const cliente = response?.cliente || {};
      setFormData((prev) => ({
        ...prev,
        ruc,
        nombre: cliente.razonSocial || cliente.nombre || prev.nombre,
        direccion: cliente.direccion || prev.direccion,
      }));
      showToast('✅ RUC encontrado', 'success');
    } catch (error: any) {
      showToast('RUC no existe o está de baja', 'info');
    } finally {
      setRucLookupLoading(false);
    }
  };

  const toggleEstado = async (id: number) => {
    const actual = proveedores.find((p) => p.id === id);
    if (!actual) return;
    
    const accion = actual.activo ? 'inactivar' : 'activar';
    const confirmado = window.confirm(
      `¿Está seguro de ${accion} el proveedor "${actual.nombre}"?`
    );
    
    if (!confirmado) return;
    
    try {
      const actualizado = await proveedoresApi.update(id, { activo: !actual.activo });
      setProveedores((prev) => prev.map((p) => (p.id === id ? actualizado : p)));
      showToast(`✅ Proveedor ${accion === 'inactivar' ? 'inactivado' : 'activado'} exitosamente`, 'success');
    } catch (error: any) {
      console.error('Error al cambiar estado:', error);
      showToast(`❌ Error: ${error?.message ?? 'Error al cambiar estado del proveedor'}`, 'error');
    }
  };

  const eliminarProveedor = async (id: number) => {
    // Esta función ahora usa toggleEstado
    await toggleEstado(id);
  };

  return (
    <section className="space-y-6">
      <div className="card flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="section-title">🚚 Gestión de Proveedores</h2>
          <p className="text-sm text-muted">Administración de proveedores y compras</p>
        </div>
        <button className="btn btn-success" onClick={abrirModalNuevo}>
          ➕ Nuevo Proveedor
        </button>
      </div>

      <div className="card space-y-4">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <div className="space-y-2 md:col-span-2">
            <label className="text-sm font-semibold text-ink">🔍 Buscar Proveedor</label>
            <input
              className="input-field"
              placeholder="Buscar por nombre, RUC, teléfono o email..."
              value={busqueda}
              onChange={(event) => setBusqueda(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-ink">Estado</label>
            <select
              className="select-field"
              value={estado}
              onChange={(event) => setEstado(event.target.value)}
            >
              <option value="">Todos</option>
              <option value="activo">Activos</option>
              <option value="inactivo">Inactivos</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="card border-l-4 border-primary">
          <div className="flex items-start justify-between">
            <h3 className="text-sm font-semibold text-muted">Total Proveedores</h3>
            <span className="text-2xl">🚚</span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-primary">{resumen.totalProveedores}</p>
        </div>
        <div className="card border-l-4 border-success">
          <div className="flex items-start justify-between">
            <h3 className="text-sm font-semibold text-muted">Proveedores Activos</h3>
            <span className="text-2xl">✅</span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-primary">{resumen.proveedoresActivos}</p>
        </div>
        <div className="card border-l-4 border-warning">
          <div className="flex items-start justify-between">
            <h3 className="text-sm font-semibold text-muted">Compras este mes</h3>
            <span className="text-2xl">📦</span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-primary">{resumen.comprasMes}</p>
        </div>
        <div className="card border-l-4 border-secondary">
          <div className="flex items-start justify-between">
            <h3 className="text-sm font-semibold text-muted">Monto en compras</h3>
            <span className="text-2xl">💰</span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-primary">
            S/ {resumen.montoCompras.toFixed(2)}
          </p>
        </div>
      </div>

      <div className="card p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
          <h3 className="text-lg font-semibold text-primary">📋 Lista de Proveedores</h3>
          <span className="text-sm text-muted">
            {proveedoresFiltrados.length} proveedor{proveedoresFiltrados.length !== 1 ? 'es' : ''}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-surface-2 text-left text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-6 py-4">RUC/DNI</th>
                <th className="px-6 py-4">Nombre</th>
                <th className="px-6 py-4">Contacto</th>
                <th className="px-6 py-4">Teléfono</th>
                <th className="px-6 py-4">Email</th>
                <th className="px-6 py-4">Dirección</th>
                <th className="px-6 py-4">Estado</th>
                <th className="px-6 py-4">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {proveedoresFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-10 text-center text-sm text-muted">
                    No se encontraron proveedores
                  </td>
                </tr>
              ) : (
                proveedoresFiltrados.map((proveedor) => (
                  <tr key={proveedor.id} className="hover:bg-surface">
                    <td className="px-6 py-4 font-semibold text-ink">{proveedor.ruc}</td>
                    <td className="px-6 py-4">{proveedor.nombre}</td>
                    <td className="px-6 py-4">{proveedor.contacto || '-'}</td>
                    <td className="px-6 py-4">{proveedor.telefono || '-'}</td>
                    <td className="px-6 py-4">{proveedor.email || '-'}</td>
                    <td className="px-6 py-4">{proveedor.direccion || '-'}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`badge ${proveedor.activo ? 'badge-success' : 'badge-warning'}`}
                      >
                        {proveedor.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-2">
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => editarProveedor(proveedor)}
                        >
                          ✏️
                        </button>
                        <button
                          className={`btn btn-sm ${proveedor.activo ? 'btn-danger' : 'btn-success'}`}
                          onClick={() => toggleEstado(proveedor.id)}
                          title={proveedor.activo ? 'Inactivar' : 'Activar'}
                        >
                          {proveedor.activo ? '🗑️' : '✅'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-card p-6 shadow-soft">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <h3 className="text-lg font-semibold text-primary">
                {proveedorEditando ? 'Editar Proveedor' : 'Nuevo Proveedor'}
              </h3>
              <button className="btn btn-outline btn-sm" onClick={() => setModalOpen(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={guardarProveedor} className="mt-4 space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-ink">RUC/DNI *</label>
                  <div className="relative">
                    <input
                      className="input-field pr-10"
                      value={formData.ruc}
                      onChange={(event) =>
                        setFormData((prev) => ({ ...prev, ruc: toUpper(event.target.value) }))
                      }
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault();
                          buscarRuc();
                        }
                      }}
                      placeholder="12345678901"
                      required
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-primary"
                      onClick={buscarRuc}
                      title="Buscar RUC"
                      disabled={rucLookupLoading}
                    >
                      {rucLookupLoading ? '⏳' : '🔍'}
                    </button>
                  </div>
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="text-sm font-semibold text-ink">Razón Social / Nombre *</label>
                  <textarea
                    className="input-field min-h-[72px]"
                    rows={2}
                    value={formData.nombre}
                    onChange={(event) =>
                      setFormData((prev) => ({ ...prev, nombre: toUpper(event.target.value) }))
                    }
                    placeholder="Nombre del proveedor"
                    required
                  />
                </div>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-ink">Contacto</label>
                  <input
                    className="input-field"
                    value={formData.contacto}
                    onChange={(event) =>
                      setFormData((prev) => ({ ...prev, contacto: toUpper(event.target.value) }))
                    }
                    placeholder="Nombre del contacto"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-ink">Teléfono *</label>
                  <input
                    className="input-field"
                    value={formData.telefono}
                    onChange={(event) =>
                      setFormData((prev) => ({ ...prev, telefono: toUpper(event.target.value) }))
                    }
                    placeholder="987654321"
                  />
                </div>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-ink">Email</label>
                  <input
                    className="input-field"
                    type="email"
                    value={formData.email}
                    onChange={(event) =>
                      setFormData((prev) => ({ ...prev, email: toUpper(event.target.value) }))
                    }
                    placeholder="proveedor@ejemplo.com"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-ink">Dirección</label>
                <textarea
                  className="input-field"
                  rows={2}
                  value={formData.direccion}
                  onChange={(event) =>
                    setFormData((prev) => ({ ...prev, direccion: toUpper(event.target.value) }))
                  }
                  placeholder="Dirección completa"
                />
              </div>

              <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-4">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {estadoCuentaModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-card p-6 shadow-soft">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <h3 className="text-lg font-semibold text-primary">Estado de Cuenta</h3>
              <button
                className="btn btn-outline btn-sm"
                onClick={() => setEstadoCuentaModal({ open: false, proveedorId: null, data: null, loading: false })}
              >
                ✕
              </button>
            </div>
            {estadoCuentaModal.loading ? (
              <div className="py-8 text-center text-muted">Cargando...</div>
            ) : estadoCuentaModal.data ? (
              <div className="mt-4 space-y-6">
                <div className="card bg-surface p-4">
                  <h4 className="font-semibold text-ink mb-2">
                    {estadoCuentaModal.data.proveedor.nombre} ({estadoCuentaModal.data.proveedor.ruc})
                  </h4>
                  <div className="grid gap-4 md:grid-cols-3 mt-4">
                    <div>
                      <p className="text-sm text-muted">Total Compras</p>
                      <p className="text-xl font-bold text-primary">
                        S/ {estadoCuentaModal.data.totalCompras.toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted">Total Pagos</p>
                      <p className="text-xl font-bold text-success">
                        S/ {estadoCuentaModal.data.totalPagos.toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted">Saldo Pendiente</p>
                      <p className={`text-xl font-bold ${estadoCuentaModal.data.saldo >= 0 ? 'text-danger' : 'text-success'}`}>
                        S/ {estadoCuentaModal.data.saldo.toFixed(2)}
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <h5 className="font-semibold text-ink mb-2">Compras ({estadoCuentaModal.data.compras.length})</h5>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {estadoCuentaModal.data.compras.length === 0 ? (
                      <p className="text-sm text-muted">No hay compras registradas</p>
                    ) : (
                      estadoCuentaModal.data.compras.map((compra) => (
                        <div key={compra.id} className="card bg-surface p-3 flex justify-between items-center">
                          <div>
                            <p className="font-semibold">{compra.numeroDocumento}</p>
                            <p className="text-sm text-muted">
                              {new Date(compra.fechaEmision).toLocaleDateString('es-ES')} -{' '}
                              {compra.tipoDocumento}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold">S/ {Number(compra.total).toFixed(2)}</p>
                            <span className={`badge ${compra.estado === 'PAGADA' ? 'badge-success' : 'badge-warning'}`}>
                              {compra.estado}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div>
                  <h5 className="font-semibold text-ink mb-2">Pagos ({estadoCuentaModal.data.pagos.length})</h5>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {estadoCuentaModal.data.pagos.length === 0 ? (
                      <p className="text-sm text-muted">No hay pagos registrados</p>
                    ) : (
                      estadoCuentaModal.data.pagos.map((pago) => (
                        <div key={pago.id} className="card bg-surface p-3 flex justify-between items-center">
                          <div>
                            <p className="font-semibold">{pago.metodoPago}</p>
                            <p className="text-sm text-muted">
                              {new Date(pago.fecha).toLocaleDateString('es-ES')}
                              {pago.referencia && ` - Ref: ${pago.referencia}`}
                            </p>
                          </div>
                          <p className="font-semibold text-success">S/ {Number(pago.monto).toFixed(2)}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      <ToastStack toasts={toasts} />
    </section>
  );
}
