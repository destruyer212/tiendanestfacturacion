import { FormEvent, useEffect, useMemo, useState } from 'react';
import ToastStack from '../components/ToastStack';
import { useToasts } from '../hooks/useToasts';
import { categoriasApi, type Categoria, type CreateCategoriaDto } from '../api/categorias';

export default function CategoriasPage() {
  const { toasts, showToast } = useToasts();
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [loading, setLoading] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [mostrarInactivas, setMostrarInactivas] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [categoriaEditando, setCategoriaEditando] = useState<Categoria | null>(null);
  const [formData, setFormData] = useState({
    nombre: '',
    descripcion: '',
    activa: true,
  });

  useEffect(() => {
    cargarCategorias();
  }, [mostrarInactivas]);

  const cargarCategorias = async () => {
    setLoading(true);
    try {
      const data = await categoriasApi.getAll(mostrarInactivas);
      setCategorias(data);
    } catch (error: any) {
      showToast(`Error al cargar categorías: ${error?.message ?? ''}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const categoriasFiltradas = useMemo(() => {
    let filtered = [...categorias];
    const query = busqueda.trim().toLowerCase();

    if (query) {
      filtered = filtered.filter((categoria) =>
        categoria.nombre.toLowerCase().includes(query) ||
        (categoria.descripcion?.toLowerCase().includes(query) ?? false),
      );
    }

    return filtered;
  }, [categorias, busqueda]);

  const resumen = useMemo(() => {
    const totalCategorias = categorias.length;
    const categoriasActivas = categorias.filter((c) => c.activa).length;
    const categoriasInactivas = categorias.filter((c) => !c.activa).length;
    return { totalCategorias, categoriasActivas, categoriasInactivas };
  }, [categorias]);

  const abrirModalNuevo = () => {
    setCategoriaEditando(null);
    setFormData({
      nombre: '',
      descripcion: '',
      activa: true,
    });
    setModalOpen(true);
  };

  const editarCategoria = (categoria: Categoria) => {
    setCategoriaEditando(categoria);
    setFormData({
      nombre: categoria.nombre,
      descripcion: categoria.descripcion || '',
      activa: categoria.activa,
    });
    setModalOpen(true);
  };

  const guardarCategoria = async (event: FormEvent) => {
    event.preventDefault();
    if (!formData.nombre.trim()) {
      showToast('El nombre de la categoría no puede estar vacío', 'error');
      return;
    }

    try {
      if (categoriaEditando) {
        await categoriasApi.update(categoriaEditando.id, formData);
        showToast('✅ Categoría actualizada', 'success');
      } else {
        await categoriasApi.create(formData);
        showToast('✅ Categoría creada', 'success');
      }
      setModalOpen(false);
      await cargarCategorias();
    } catch (error: any) {
      showToast(`Error: ${error?.message ?? 'Error desconocido'}`, 'error');
    }
  };

  const toggleActiva = async (id: number) => {
    try {
      const categoria = categorias.find(c => c.id === id);
      if (!categoria) return;
      
      const accion = categoria.activa ? 'inactivar' : 'activar';
      const confirmado = window.confirm(
        `¿Está seguro de ${accion} la categoría "${categoria.nombre}"?`
      );
      
      if (!confirmado) return;
      
      try {
        await categoriasApi.toggleActiva(id);
        showToast(`✅ Categoría ${accion === 'inactivar' ? 'inactivada' : 'activada'} exitosamente`, 'success');
        await cargarCategorias();
      } catch (error: any) {
        showToast(`Error: ${error?.message ?? ''}`, 'error');
      }
    } catch (error: any) {
      console.error('Error:', error);
    }
  };

  const eliminarCategoria = async (id: number) => {
    // Esta función ahora usa toggleActiva
    await toggleActiva(id);
  };

  return (
    <section className="space-y-6">
      <div className="card flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="section-title">📁 Gestión de Categorías</h2>
          <p className="text-sm text-muted">Administra el catálogo de categorías de productos</p>
        </div>
        <button className="btn btn-success" onClick={abrirModalNuevo}>
          ➕ Nueva Categoría
        </button>
      </div>

      {/* Resumen */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="card bg-surface p-4">
          <div className="text-sm text-muted">Total Categorías</div>
          <div className="text-2xl font-bold text-primary">{resumen.totalCategorias}</div>
        </div>
        <div className="card bg-surface p-4">
          <div className="text-sm text-muted">Categorías Activas</div>
          <div className="text-2xl font-bold text-success">{resumen.categoriasActivas}</div>
        </div>
        <div className="card bg-surface p-4">
          <div className="text-sm text-muted">Categorías Inactivas</div>
          <div className="text-2xl font-bold text-warning">{resumen.categoriasInactivas}</div>
        </div>
      </div>

      {/* Filtros */}
      <div className="card">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="text-sm font-semibold text-ink">🔍 Buscar Categoría</label>
            <input
              className="input-field"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por nombre o descripción..."
            />
          </div>
          <div>
            <label className="text-sm font-semibold text-ink">Filtros</label>
            <div className="flex items-center gap-4 mt-2">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={mostrarInactivas}
                  onChange={(e) => setMostrarInactivas(e.target.checked)}
                />
                <span className="text-sm">Mostrar inactivas</span>
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Tabla de Categorías */}
      <div className="card">
        <h3 className="text-lg font-semibold text-ink mb-4">📋 Lista de Categorías</h3>
        {loading ? (
          <div className="py-8 text-center text-muted">Cargando...</div>
        ) : categoriasFiltradas.length === 0 ? (
          <div className="py-8 text-center text-muted">No hay categorías</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-surface">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold">ID</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Nombre</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Descripción</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Estado</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {categoriasFiltradas.map((categoria) => (
                  <tr key={categoria.id} className="hover:bg-surface">
                    <td className="px-4 py-3 font-semibold">#{categoria.id}</td>
                    <td className="px-4 py-3 font-semibold">{categoria.nombre}</td>
                    <td className="px-4 py-3 text-sm text-muted">
                      {categoria.descripcion || '-'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`badge ${categoria.activa ? 'badge-success' : 'badge-danger'}`}>
                        {categoria.activa ? 'Activa' : 'Inactiva'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => editarCategoria(categoria)}
                          title="Editar"
                        >
                          ✏️
                        </button>
                        <button
                          className={`btn btn-sm ${categoria.activa ? 'btn-danger' : 'btn-success'}`}
                          onClick={() => toggleActiva(categoria.id)}
                          title={categoria.activa ? 'Inactivar' : 'Activar'}
                        >
                          {categoria.activa ? '🗑️' : '✅'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Nueva/Editar Categoría */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-card p-6 shadow-soft">
            <div className="flex items-center justify-between border-b border-border pb-4 mb-4">
              <h3 className="text-lg font-semibold text-primary">
                {categoriaEditando ? 'Editar Categoría' : 'Nueva Categoría'}
              </h3>
              <button
                className="btn btn-outline btn-sm"
                onClick={() => setModalOpen(false)}
              >
                ✕
              </button>
            </div>
            <form onSubmit={guardarCategoria} className="space-y-4">
              <div>
                <label className="text-sm font-semibold text-ink">Nombre *</label>
                <input
                  className="input-field"
                  value={formData.nombre}
                  onChange={(e) => setFormData((prev) => ({ ...prev, nombre: e.target.value }))}
                  placeholder="Ej: Bebidas, Snacks, Limpieza..."
                  required
                />
                <p className="text-xs text-muted mt-1">
                  El nombre se normalizará automáticamente (mayúsculas, sin tildes, sin espacios dobles)
                </p>
              </div>

              <div>
                <label className="text-sm font-semibold text-ink">Descripción</label>
                <textarea
                  className="input-field"
                  rows={3}
                  value={formData.descripcion}
                  onChange={(e) => setFormData((prev) => ({ ...prev, descripcion: e.target.value }))}
                  placeholder="Descripción opcional de la categoría..."
                />
              </div>

              <div>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.activa}
                    onChange={(e) => setFormData((prev) => ({ ...prev, activa: e.target.checked }))}
                  />
                  <span className="text-sm font-semibold text-ink">Categoría activa</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 border-t border-border pt-4">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalOpen(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ToastStack toasts={toasts} />
    </section>
  );
}
