import { FormEvent, useEffect, useMemo, useState } from 'react';
import { categoriasApi, Categoria } from '../api/categorias';
import { Producto, productosApi } from '../api/productos';
import { exportacionApi } from '../api/exportacion';
import ToastStack from '../components/ToastStack';
import { useToasts } from '../hooks/useToasts';

export default function ProductosPage() {
  const { toasts, showToast } = useToasts();
  const [productos, setProductos] = useState<Producto[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [loading, setLoading] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [estado, setEstado] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [productoEditando, setProductoEditando] = useState<Producto | null>(null);
  const [formData, setFormData] = useState({
    nombre: '',
    categoriaId: '',
    codigo: '',
    codigoBarras: '',
    precio: '',
    precioCompra: '',
    stock: '',
    descripcion: '',
  });

  const cargarProductos = async () => {
    setLoading(true);
    try {
      const data = await productosApi.getAll();
      setProductos(data);
    } catch (err) {
      console.error('Error al cargar productos:', err);
      showToast('Error al cargar productos', 'error');
    } finally {
      setLoading(false);
    }
  };

  const cargarCategorias = async () => {
    try {
      // Cargar todas las categorías (activas e inactivas) para ver todas las que están siendo usadas
      const data = await categoriasApi.getAll(true);
      setCategorias(data || []);
    } catch (err) {
      console.error('Error al cargar categorías:', err);
    }
  };

  useEffect(() => {
    cargarProductos();
    cargarCategorias();
  }, []);

  const productosFiltrados = useMemo(() => {
    let filtered = [...productos];
    const query = busqueda.trim().toLowerCase();

    if (query) {
      filtered = filtered.filter((producto) =>
        producto.nombre.toLowerCase().includes(query) ||
        (producto.codigo?.toLowerCase().includes(query) ?? false) ||
        (producto.codigoBarras?.toLowerCase().includes(query) ?? false),
      );
    }

    if (categoriaId) {
      filtered = filtered.filter(
        (producto) => Number(producto.categoriaId) === Number(categoriaId),
      );
    }

    if (estado) {
      filtered = filtered.filter((producto) =>
        estado === 'activo' ? producto.activo : !producto.activo,
      );
    }

    return filtered;
  }, [productos, busqueda, categoriaId, estado]);

  const abrirModalNuevo = () => {
    setProductoEditando(null);
    setFormData({
      nombre: '',
      categoriaId: '',
      codigo: '',
      codigoBarras: '',
      precio: '',
      stock: '',
      descripcion: '',
    });
    setModalOpen(true);
  };

  const editarProducto = async (id: number) => {
    try {
      const producto = await productosApi.getById(id);
      setProductoEditando(producto);
      setFormData({
        nombre: producto.nombre,
        categoriaId: producto.categoriaId ? String(producto.categoriaId) : '',
        codigo: producto.codigo || '',
        codigoBarras: producto.codigoBarras || '',
        precio: String(producto.precio ?? ''),
        precioCompra: producto.precioCompra != null ? String(producto.precioCompra) : '',
        stock: String(producto.stock ?? ''),
        descripcion: producto.descripcion || '',
      });
      setModalOpen(true);
    } catch (err) {
      console.error('Error al cargar producto:', err);
      showToast('Error al cargar producto', 'error');
    }
  };

  const guardarProducto = async (event: FormEvent) => {
    event.preventDefault();

    const payload: Partial<Producto> = {
      nombre: formData.nombre,
      codigo: formData.codigo || undefined,
      codigoBarras: formData.codigoBarras || undefined,
      precio: Number(formData.precio),
      precioCompra:
        formData.precioCompra && formData.precioCompra.trim() !== ''
          ? Number(formData.precioCompra)
          : undefined,
      stock: Number(formData.stock),
      descripcion: formData.descripcion || undefined,
      categoriaId: formData.categoriaId ? Number(formData.categoriaId) : undefined,
    };

    try {
      if (productoEditando) {
        await productosApi.update(productoEditando.id, payload);
        showToast('✅ Producto actualizado exitosamente', 'success');
      } else {
        await productosApi.create(payload);
        showToast('✅ Producto creado exitosamente', 'success');
      }
      setModalOpen(false);
      await cargarProductos();
    } catch (err: any) {
      console.error('Error al guardar producto:', err);
      showToast(`❌ Error: ${err?.message ?? 'Error al guardar producto'}`, 'error');
    }
  };

  const toggleEstadoProducto = async (id: number) => {
    try {
      const producto = productos.find(p => p.id === id);
      if (!producto) return;
      
      const accion = producto.activo ? 'inactivar' : 'activar';
      const confirmado = window.confirm(
        `¿Está seguro de ${accion} el producto "${producto.nombre}"?`
      );
      
      if (!confirmado) return;
      
      try {
        await productosApi.toggleActivo(id);
        showToast(`✅ Producto ${accion === 'inactivar' ? 'inactivado' : 'activado'} exitosamente`, 'success');
        // Recargar productos incluyendo inactivos para que el filtro funcione
        await cargarProductos();
      } catch (err: any) {
        console.error('Error al cambiar estado del producto:', err);
        showToast(`❌ Error: ${err?.message ?? 'Error al cambiar estado del producto'}`, 'error');
      }
    } catch (err: any) {
      console.error('Error:', err);
    }
  };

  const eliminarProducto = async (id: number) => {
    // Esta función ahora usa toggleEstadoProducto
    await toggleEstadoProducto(id);
  };

  const exportarProductos = async () => {
    try {
      showToast('Generando archivo Excel...', 'info');
      const filtros = {
        categoriaId: categoriaId ? Number(categoriaId) : undefined,
        busqueda: busqueda || undefined,
        activo: estado ? (estado === 'activo' ? true : false) : undefined,
      };
      await exportacionApi.exportarProductos(filtros);
      showToast('✅ Productos exportados exitosamente a Excel', 'success');
    } catch (error: any) {
      console.error('Error al exportar productos:', error);
      showToast(`❌ Error: ${error?.message ?? 'Error al exportar productos'}`, 'error');
    }
  };

  return (
    <section className="space-y-6">
      <div className="card flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="section-title">🛍️ Gestión de Productos</h2>
          <p className="text-sm text-muted">Administración completa de productos</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button className="btn btn-secondary" onClick={exportarProductos}>
            📥 Exportar Excel
          </button>
          <button className="btn btn-success" onClick={abrirModalNuevo}>
            ➕ Nuevo Producto
          </button>
        </div>
      </div>

      <div className="card space-y-4">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="space-y-2 md:col-span-2">
            <label className="text-sm font-semibold text-ink">🔍 Buscar Producto</label>
            <input
              className="input-field"
              placeholder="Buscar por nombre, código o código de barras..."
              value={busqueda}
              onChange={(event) => setBusqueda(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-ink">Categoría</label>
            <select
              className="select-field"
              value={categoriaId}
              onChange={(event) => setCategoriaId(event.target.value)}
            >
              <option value="">Todas las categorías</option>
              {categorias.map((categoria) => (
                <option key={categoria.id} value={categoria.id}>
                  {categoria.nombre}{!categoria.activa ? ' (Inactiva)' : ''}
                </option>
              ))}
            </select>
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
          <h3 className="text-lg font-semibold text-primary">Lista de Productos</h3>
          <span className="text-sm text-muted">
            {productosFiltrados.length} producto{productosFiltrados.length !== 1 ? 's' : ''}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-surface-2 text-left text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-6 py-4">Código</th>
                <th className="px-6 py-4">Producto</th>
                <th className="px-6 py-4">Categoría</th>
                <th className="px-6 py-4">Precio</th>
                <th className="px-6 py-4">Stock</th>
                <th className="px-6 py-4">Estado</th>
                <th className="px-6 py-4">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-sm text-muted">
                    <div className="flex flex-col items-center gap-3">
                      <div className="h-10 w-10 animate-spin rounded-full border-4 border-border border-t-primary" />
                      Cargando productos...
                    </div>
                  </td>
                </tr>
              ) : productosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-sm text-muted">
                    No se encontraron productos
                  </td>
                </tr>
              ) : (
                productosFiltrados.map((producto) => (
                  <tr key={producto.id} className="hover:bg-surface">
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        <span className="inline-flex items-center rounded-lg bg-surface px-3 py-1 text-xs font-semibold text-primary">
                          {producto.codigo || 'N/A'}
                        </span>
                        {producto.codigoBarras && (
                          <span className="text-xs text-muted pl-1">
                            📊 {producto.codigoBarras}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-semibold text-ink">{producto.nombre}</p>
                      {producto.descripcion ? (
                        <p className="mt-1 text-xs text-muted">
                          {producto.descripcion.length > 40
                            ? `${producto.descripcion.slice(0, 40)}...`
                            : producto.descripcion}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-6 py-4">
                      {(() => {
                        const categoriaProducto = producto.categoria;
                        if (!categoriaProducto) {
                          return (
                            <span className="badge badge-warning" title="Sin categoría asignada">
                              Sin categoría
                            </span>
                          );
                        }
                        // Buscar la categoría en la lista cargada para verificar si está activa
                        const categoriaEnLista = categorias.find(c => c.id === categoriaProducto.id);
                        const categoriaInactiva = categoriaEnLista ? !categoriaEnLista.activa : false;
                        const categoriaNoExiste = !categoriaEnLista;
                        
                        if (categoriaNoExiste) {
                          return (
                            <span className="badge badge-danger" title="Categoría no existe o fue eliminada">
                              {categoriaProducto.nombre}
                            </span>
                          );
                        }
                        if (categoriaInactiva) {
                          return (
                            <span className="badge badge-warning" title="Categoría inactiva">
                              {categoriaProducto.nombre} ⚠️
                            </span>
                          );
                        }
                        return (
                          <span className="badge badge-info">
                            {categoriaProducto.nombre}
                          </span>
                        );
                      })()}
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-semibold text-primary">
                        S/ {Number(producto.precio).toFixed(2)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`font-semibold ${
                          producto.stock === 0 ? 'text-danger' : 'text-success'
                        }`}
                      >
                        {producto.stock}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {producto.activo ? (
                        <span className="badge badge-success">Activo</span>
                      ) : (
                        <span className="badge badge-danger">Inactivo</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => editarProducto(producto.id)}
                          title="Editar"
                        >
                          ✏️
                        </button>
                        <button
                          className={`btn btn-sm ${producto.activo ? 'btn-danger' : 'btn-success'}`}
                          onClick={() => toggleEstadoProducto(producto.id)}
                          title={producto.activo ? 'Inactivar' : 'Activar'}
                        >
                          {producto.activo ? '🗑️' : '✅'}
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
          <div className="w-full max-w-3xl rounded-2xl bg-card p-6 shadow-soft">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <h3 className="text-lg font-semibold text-primary">
                {productoEditando ? '✏️ Editar Producto' : '➕ Nuevo Producto'}
              </h3>
              <button className="btn btn-outline btn-sm" onClick={() => setModalOpen(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={guardarProducto} className="mt-6 space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-ink">Nombre del Producto *</label>
                  <input
                    className="input-field"
                    value={formData.nombre}
                    onChange={(event) =>
                      setFormData((prev) => ({ ...prev, nombre: event.target.value }))
                    }
                    required
                    placeholder="Ej: Coca Cola 500ml"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-ink">Categoría *</label>
                  <select
                    className="select-field"
                    value={formData.categoriaId}
                    onChange={(event) =>
                      setFormData((prev) => ({ ...prev, categoriaId: event.target.value }))
                    }
                    required
                  >
                    <option value="">Seleccione categoría</option>
                    {categorias.map((categoria) => (
                      <option key={categoria.id} value={categoria.id}>
                        {categoria.nombre}{!categoria.activa ? ' (Inactiva)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-ink">Código Interno</label>
                  <input
                    className="input-field"
                    value={formData.codigo}
                    onChange={(event) =>
                      setFormData((prev) => ({ ...prev, codigo: event.target.value }))
                    }
                    placeholder="Ej: COCA-500"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-ink">Código de Barras</label>
                  <input
                    className="input-field"
                    value={formData.codigoBarras}
                    onChange={(event) =>
                      setFormData((prev) => ({ ...prev, codigoBarras: event.target.value }))
                    }
                    placeholder="Ej: 7750123456789"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-ink">Precio Venta (S/) *</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    className="input-field"
                    value={formData.precio}
                    onChange={(event) =>
                      setFormData((prev) => ({ ...prev, precio: event.target.value }))
                    }
                    required
                    placeholder="0.00"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-ink">Precio Compra (S/)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    className="input-field"
                    value={formData.precioCompra}
                    onChange={(event) =>
                      setFormData((prev) => ({ ...prev, precioCompra: event.target.value }))
                    }
                    placeholder="0.00"
                  />
                </div>
              </div>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-ink">Stock Inicial *</label>
                  <input
                    type="number"
                    min={0}
                    className="input-field"
                    value={formData.stock}
                    onChange={(event) =>
                      setFormData((prev) => ({ ...prev, stock: event.target.value }))
                    }
                    required
                    placeholder="0"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="text-sm font-semibold text-ink">Descripción</label>
                  <textarea
                    className="input-field min-h-[120px]"
                    value={formData.descripcion}
                    onChange={(event) =>
                      setFormData((prev) => ({ ...prev, descripcion: event.target.value }))
                    }
                    placeholder="Descripción del producto"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="submit" className="btn btn-success">
                  💾 Guardar Producto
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
