import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Cliente, clientesApi } from '../api/clientes';
import { exportacionApi } from '../api/exportacion';
import ToastStack from '../components/ToastStack';
import { useToasts } from '../hooks/useToasts';

export default function ClientesPage() {
  const { toasts, showToast } = useToasts();
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [estado, setEstado] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [clienteEditando, setClienteEditando] = useState<Cliente | null>(null);
  const [formData, setFormData] = useState({
    nombre: '',
    apellido: '',
    telefono: '',
    email: '',
    direccion: '',
  });

  const cargarClientes = async () => {
    setLoading(true);
    try {
      const data = await clientesApi.getAll();
      setClientes(data);
    } catch (err) {
      console.error('Error al cargar clientes:', err);
      showToast('Error al cargar clientes', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarClientes();
  }, []);

  const clientesFiltrados = useMemo(() => {
    let filtered = [...clientes];
    const query = busqueda.trim().toLowerCase();

    if (query) {
      filtered = filtered.filter((cliente) =>
        cliente.nombre.toLowerCase().includes(query) ||
        (cliente.apellido?.toLowerCase().includes(query) ?? false) ||
        (cliente.telefono?.includes(query) ?? false) ||
        (cliente.email?.toLowerCase().includes(query) ?? false),
      );
    }

    if (estado) {
      filtered = filtered.filter((cliente) =>
        estado === 'activo' ? cliente.activo : !cliente.activo,
      );
    }

    return filtered;
  }, [clientes, busqueda, estado]);

  const abrirModalNuevo = () => {
    setClienteEditando(null);
    setFormData({
      nombre: '',
      apellido: '',
      telefono: '',
      email: '',
      direccion: '',
    });
    setModalOpen(true);
  };

  const editarCliente = async (id: number) => {
    try {
      const cliente = await clientesApi.getById(id);
      setClienteEditando(cliente);
      setFormData({
        nombre: cliente.nombre,
        apellido: cliente.apellido || '',
        telefono: cliente.telefono || '',
        email: cliente.email || '',
        direccion: cliente.direccion || '',
      });
      setModalOpen(true);
    } catch (err) {
      console.error('Error al cargar cliente:', err);
      showToast('Error al cargar cliente', 'error');
    }
  };

  const guardarCliente = async (event: FormEvent) => {
    event.preventDefault();

    const payload: any = {
      nombre: formData.nombre,
    };

    // Solo agregar campos si tienen valor
    if (formData.apellido && formData.apellido.trim()) {
      payload.apellido = formData.apellido.trim();
    }
    if (formData.telefono && formData.telefono.trim()) {
      payload.telefono = formData.telefono.trim();
    }
    if (formData.email && formData.email.trim()) {
      payload.email = formData.email.trim();
    }
    if (formData.direccion && formData.direccion.trim()) {
      payload.direccion = formData.direccion.trim();
    }

    try {
      if (clienteEditando) {
        await clientesApi.update(clienteEditando.id, payload);
        showToast('✅ Cliente actualizado exitosamente', 'success');
      } else {
        await clientesApi.create(payload);
        showToast('✅ Cliente creado exitosamente', 'success');
      }
      setModalOpen(false);
      await cargarClientes();
    } catch (err: any) {
      console.error('Error al guardar cliente:', err);
      showToast(`❌ Error: ${err?.message ?? 'Error al guardar cliente'}`, 'error');
    }
  };

  const toggleEstadoCliente = async (id: number) => {
    try {
      const cliente = clientes.find(c => c.id === id);
      if (!cliente) return;
      
      const nombreCompleto = `${cliente.nombre} ${cliente.apellido ?? ''}`.trim();
      const accion = cliente.activo ? 'inactivar' : 'activar';
      const confirmado = window.confirm(
        `¿Está seguro de ${accion} el cliente "${nombreCompleto}"?`
      );
      
      if (!confirmado) return;
      
      try {
        await clientesApi.toggleActivo(id);
        showToast(`✅ Cliente ${accion === 'inactivar' ? 'inactivado' : 'activado'} exitosamente`, 'success');
        await cargarClientes();
      } catch (err: any) {
        console.error('Error al cambiar estado del cliente:', err);
        showToast(`❌ Error: ${err?.message ?? 'Error al cambiar estado del cliente'}`, 'error');
      }
    } catch (err: any) {
      console.error('Error:', err);
    }
  };

  const eliminarCliente = async (id: number) => {
    // Esta función ahora usa toggleEstadoCliente
    await toggleEstadoCliente(id);
  };

  const exportarClientes = async () => {
    try {
      showToast('Generando archivo Excel...', 'info');
      const filtros = {
        busqueda: busqueda || undefined,
        activo: estado ? (estado === 'activo' ? true : false) : undefined,
      };
      await exportacionApi.exportarClientes(filtros);
      showToast('✅ Clientes exportados exitosamente a Excel', 'success');
    } catch (error: any) {
      console.error('Error al exportar clientes:', error);
      showToast(`❌ Error: ${error?.message ?? 'Error al exportar clientes'}`, 'error');
    }
  };

  return (
    <section className="space-y-6">
      <div className="card flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="section-title">👥 Gestión de Clientes</h2>
          <p className="text-sm text-muted">Administración de base de clientes</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button className="btn btn-secondary" onClick={exportarClientes}>
            📥 Exportar Excel
          </button>
          <button className="btn btn-success" onClick={abrirModalNuevo}>
            ➕ Nuevo Cliente
          </button>
        </div>
      </div>

      <div className="card space-y-4">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <div className="space-y-2 md:col-span-2">
            <label className="text-sm font-semibold text-ink">🔍 Buscar Cliente</label>
            <input
              className="input-field"
              placeholder="Buscar por nombre, teléfono o email..."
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

      <div className="card p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
          <h3 className="text-lg font-semibold text-primary">Lista de Clientes</h3>
          <span className="text-sm text-muted">
            {clientesFiltrados.length} cliente{clientesFiltrados.length !== 1 ? 's' : ''}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-surface-2 text-left text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-6 py-4">Nombre Completo</th>
                <th className="px-6 py-4">Teléfono</th>
                <th className="px-6 py-4">Email</th>
                <th className="px-6 py-4">Dirección</th>
                <th className="px-6 py-4">Estado</th>
                <th className="px-6 py-4">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-muted">
                    <div className="flex flex-col items-center gap-3">
                      <div className="h-10 w-10 animate-spin rounded-full border-4 border-border border-t-primary" />
                      Cargando clientes...
                    </div>
                  </td>
                </tr>
              ) : clientesFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-muted">
                    No se encontraron clientes
                  </td>
                </tr>
              ) : (
                clientesFiltrados.map((cliente) => {
                  const nombreCompleto = `${cliente.nombre} ${cliente.apellido ?? ''}`.trim();
                  return (
                    <tr key={cliente.id} className="hover:bg-surface">
                      <td className="px-6 py-4">
                        <p className="text-sm font-semibold text-ink">{nombreCompleto}</p>
                      </td>
                      <td className="px-6 py-4">{cliente.telefono || '-'}</td>
                      <td className="px-6 py-4">{cliente.email || '-'}</td>
                      <td className="px-6 py-4 text-xs text-muted">
                        {cliente.direccion || '-'}
                      </td>
                      <td className="px-6 py-4">
                        {cliente.activo ? (
                          <span className="badge badge-success">Activo</span>
                        ) : (
                          <span className="badge badge-danger">Inactivo</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2">
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => editarCliente(cliente.id)}
                            title="Editar"
                          >
                            ✏️
                          </button>
                          <button
                            className={`btn btn-sm ${cliente.activo ? 'btn-danger' : 'btn-success'}`}
                            onClick={() => toggleEstadoCliente(cliente.id)}
                            title={cliente.activo ? 'Inactivar' : 'Activar'}
                          >
                            {cliente.activo ? '🗑️' : '✅'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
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
                {clienteEditando ? '✏️ Editar Cliente' : '➕ Nuevo Cliente'}
              </h3>
              <button className="btn btn-outline btn-sm" onClick={() => setModalOpen(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={guardarCliente} className="mt-6 space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-ink">Nombre *</label>
                  <input
                    className="input-field"
                    value={formData.nombre}
                    onChange={(event) =>
                      setFormData((prev) => ({ ...prev, nombre: event.target.value }))
                    }
                    required
                    placeholder="Ej: Juan"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-ink">Apellido</label>
                  <input
                    className="input-field"
                    value={formData.apellido}
                    onChange={(event) =>
                      setFormData((prev) => ({ ...prev, apellido: event.target.value }))
                    }
                    placeholder="Ej: Pérez"
                  />
                </div>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-ink">Teléfono</label>
                  <input
                    className="input-field"
                    value={formData.telefono}
                    onChange={(event) =>
                      setFormData((prev) => ({ ...prev, telefono: event.target.value }))
                    }
                    placeholder="Ej: 987654321"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-ink">Email</label>
                  <input
                    type="email"
                    className="input-field"
                    value={formData.email}
                    onChange={(event) =>
                      setFormData((prev) => ({ ...prev, email: event.target.value }))
                    }
                    placeholder="Ej: juan@email.com"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-ink">Dirección</label>
                <input
                  className="input-field"
                  value={formData.direccion}
                  onChange={(event) =>
                    setFormData((prev) => ({ ...prev, direccion: event.target.value }))
                  }
                  placeholder="Ej: Av. Arequipa 123, Lima"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="submit" className="btn btn-success">
                  💾 Guardar Cliente
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalOpen(false)}
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      <ToastStack toasts={toasts} />
    </section>
  );
}
