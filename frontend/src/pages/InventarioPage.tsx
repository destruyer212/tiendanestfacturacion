import { FormEvent, useEffect, useMemo, useState } from 'react';
import { categoriasApi, Categoria } from '../api/categorias';
import { inventarioApi, InventarioResumen } from '../api/inventario';
import { Producto, productosApi } from '../api/productos';
import { exportacionApi } from '../api/exportacion';

const STOCK_WARNING = 10;
const STOCK_HIGH = 50;

type ToastType = 'success' | 'error' | 'info';

type Toast = {
  id: number;
  message: string;
  type: ToastType;
};

const formatCurrency = (value: number) =>
  `S/ ${value.toLocaleString('es-PE', { minimumFractionDigits: 2 })}`;

const formatNumber = (value: number) => value.toLocaleString('es-PE');

export default function InventarioPage() {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [resumen, setResumen] = useState<InventarioResumen | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [filtroStock, setFiltroStock] = useState('');
  const [ordenarPor, setOrdenarPor] = useState('nombre');
  const [selectedProducto, setSelectedProducto] = useState<Producto | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [modalEditarOpen, setModalEditarOpen] = useState(false);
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

  const showToast = (message: string, type: ToastType = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 3000);
  };

  const cargarInventario = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await inventarioApi.getCompleto();
      setProductos(data.productos || []);
      setResumen(data.resumen || null);
    } catch (err) {
      console.error('Error al cargar inventario:', err);
      setError('Error al cargar el inventario. Por favor, intente nuevamente.');
      showToast('❌ Error al cargar el inventario', 'error');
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
    cargarInventario();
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

    if (filtroStock) {
      filtered = filtered.filter((producto) => {
        const stock = Number(producto.stock);
        if (filtroStock === 'sin-stock') return stock === 0;
        if (filtroStock === 'bajo-stock') return stock > 0 && stock < STOCK_WARNING;
        if (filtroStock === 'normal') return stock >= STOCK_WARNING && stock < STOCK_HIGH;
        if (filtroStock === 'alto') return stock >= STOCK_HIGH;
        return true;
      });
    }

    filtered.sort((a, b) => {
      const precioA = Number(a.precio);
      const precioB = Number(b.precio);
      const stockA = Number(a.stock);
      const stockB = Number(b.stock);

      switch (ordenarPor) {
        case 'nombre':
          return a.nombre.localeCompare(b.nombre);
        case 'stock-asc':
          return stockA - stockB;
        case 'stock-desc':
          return stockB - stockA;
        case 'precio-asc':
          return precioA - precioB;
        case 'precio-desc':
          return precioB - precioA;
        case 'valor-desc':
          return stockB * precioB - stockA * precioA;
        default:
          return 0;
      }
    });

    return filtered;
  }, [productos, busqueda, categoriaId, filtroStock, ordenarPor]);

  const resumenFallback = useMemo(() => {
    const totalProductos = productos.length;
    const totalStock = productos.reduce((sum, producto) => sum + Number(producto.stock || 0), 0);
    const valorTotal = productos.reduce(
      (sum, producto) => sum + Number(producto.stock || 0) * Number(producto.precio || 0),
      0,
    );
    const productosBajoStock = productos.filter(
      (producto) => Number(producto.stock) > 0 && Number(producto.stock) < STOCK_WARNING,
    ).length;
    const productosSinStock = productos.filter((producto) => Number(producto.stock) === 0).length;

    return {
      totalProductos,
      totalStock,
      valorTotal: Number(valorTotal.toFixed(2)),
      productosBajoStock,
      productosSinStock,
    };
  }, [productos]);

  const resumenActual = resumen ?? resumenFallback;

  const limpiarFiltros = () => {
    setBusqueda('');
    setCategoriaId('');
    setFiltroStock('');
    setOrdenarPor('nombre');
  };

  const exportarInventario = async () => {
    try {
      showToast('Generando archivo Excel...', 'info');
      const filtros = {
        categoriaId: categoriaId ? Number(categoriaId) : undefined,
        busqueda: busqueda || undefined,
        filtroStock: filtroStock || undefined,
      };
      await exportacionApi.exportarInventario(false, filtros);
      showToast('✅ Inventario exportado exitosamente a Excel', 'success');
    } catch (error: any) {
      console.error('Error al exportar inventario:', error);
      showToast(`❌ Error: ${error?.message ?? 'Error al exportar inventario'}`, 'error');
    }
  };

  const verDetalle = async (productoId: number) => {
    try {
      const producto = productos.find((p) => p.id === productoId) ??
        (await productosApi.getById(productoId));
      setSelectedProducto(producto);
    } catch (err) {
      console.error('Error al cargar detalle:', err);
      showToast('Error al cargar detalles del producto', 'error');
    }
  };

  const editarProducto = async (producto: Producto) => {
    try {
      const productoCompleto = await productosApi.getById(producto.id);
      setProductoEditando(productoCompleto);
      setFormData({
        nombre: productoCompleto.nombre,
        categoriaId: productoCompleto.categoriaId ? String(productoCompleto.categoriaId) : '',
        codigo: productoCompleto.codigo || '',
        codigoBarras: productoCompleto.codigoBarras || '',
        precio: String(productoCompleto.precio ?? ''),
        precioCompra: productoCompleto.precioCompra != null ? String(productoCompleto.precioCompra) : '',
        stock: String(productoCompleto.stock ?? ''),
        descripcion: productoCompleto.descripcion || '',
      });
      setModalEditarOpen(true);
      setSelectedProducto(null); // Cerrar modal de detalles si está abierto
    } catch (err) {
      console.error('Error al cargar producto:', err);
      showToast('Error al cargar producto', 'error');
    }
  };

  const guardarProducto = async (event: FormEvent) => {
    event.preventDefault();

    if (!productoEditando) return;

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
      await productosApi.update(productoEditando.id, payload);
      showToast('✅ Producto actualizado exitosamente', 'success');
      setModalEditarOpen(false);
      setProductoEditando(null);
      await cargarInventario();
    } catch (err: any) {
      console.error('Error al guardar producto:', err);
      showToast(`❌ Error: ${err?.message ?? 'Error al guardar producto'}`, 'error');
    }
  };

  const getEstadoBadge = (stock: number) => {
    if (stock === 0) {
      return <span className="badge badge-danger text-[10px] px-1 py-0.5">Sin Stock</span>;
    }
    if (stock < STOCK_WARNING) {
      return <span className="badge badge-warning text-[10px] px-1 py-0.5">Bajo</span>;
    }
    if (stock >= STOCK_HIGH) {
      return <span className="badge badge-success text-[10px] px-1 py-0.5">Alto</span>;
    }
    return <span className="badge badge-info text-[10px] px-1 py-0.5">OK</span>;
  };

  return (
    <section className="space-y-6">
      <div className="card flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="section-title">📦 Gestión de Inventario</h2>
          <p className="text-sm text-muted">Control completo de stock y productos</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button className="btn btn-secondary" onClick={exportarInventario}>
            📥 Exportar Excel
          </button>
          <button className="btn btn-primary" onClick={cargarInventario}>
            🔄 Actualizar
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <div className="card border-l-4 border-info">
          <div className="flex items-start justify-between">
            <h3 className="text-sm font-semibold text-muted">Total Productos</h3>
            <span className="text-2xl">📦</span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-primary">
            {resumenActual.totalProductos ?? 0}
          </p>
          <p className="mt-2 text-xs text-muted">Productos activos</p>
        </div>
        <div className="card border-l-4 border-success">
          <div className="flex items-start justify-between">
            <h3 className="text-sm font-semibold text-muted">Total Stock</h3>
            <span className="text-2xl">📊</span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-primary">
            {formatNumber(resumenActual.totalStock ?? 0)}
          </p>
          <p className="mt-2 text-xs text-muted">Unidades disponibles</p>
        </div>
        <div className="card border-l-4 border-primary">
          <div className="flex items-start justify-between">
            <h3 className="text-sm font-semibold text-muted">Valor Total</h3>
            <span className="text-2xl">💵</span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-primary">
            {formatCurrency(resumenActual.valorTotal ?? 0)}
          </p>
          <p className="mt-2 text-xs text-muted">Valor del inventario</p>
        </div>
        <div className="card border-l-4 border-warning">
          <div className="flex items-start justify-between">
            <h3 className="text-sm font-semibold text-muted">Bajo Stock</h3>
            <span className="text-2xl">⚠️</span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-primary">
            {resumenActual.productosBajoStock ?? 0}
          </p>
          <p className="mt-2 text-xs text-muted">Requieren atención</p>
        </div>
        <div className="card border-l-4 border-danger">
          <div className="flex items-start justify-between">
            <h3 className="text-sm font-semibold text-muted">Sin Stock</h3>
            <span className="text-2xl">🚫</span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-primary">
            {resumenActual.productosSinStock ?? 0}
          </p>
          <p className="mt-2 text-xs text-muted">Agotados</p>
        </div>
      </div>

      <div className="card space-y-4">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5 xl:items-end">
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
            <label className="text-sm font-semibold text-ink">Estado de Stock</label>
            <select
              className="select-field"
              value={filtroStock}
              onChange={(event) => setFiltroStock(event.target.value)}
            >
              <option value="">Todos</option>
              <option value="sin-stock">Sin Stock</option>
              <option value="bajo-stock">Bajo Stock (&lt; 10)</option>
              <option value="normal">Stock Normal</option>
              <option value="alto">Stock Alto (&gt; 50)</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-ink">Ordenar Por</label>
            <select
              className="select-field"
              value={ordenarPor}
              onChange={(event) => setOrdenarPor(event.target.value)}
            >
              <option value="nombre">Nombre (A-Z)</option>
              <option value="stock-asc">Stock (Menor a Mayor)</option>
              <option value="stock-desc">Stock (Mayor a Menor)</option>
              <option value="precio-asc">Precio (Menor a Mayor)</option>
              <option value="precio-desc">Precio (Mayor a Menor)</option>
              <option value="valor-desc">Valor Total (Mayor a Menor)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button className="btn btn-secondary" onClick={limpiarFiltros}>
            🔄 Limpiar
          </button>
          <button className="btn btn-primary" onClick={exportarInventario}>
            📥 Exportar
          </button>
        </div>
      </div>

      <div className="card p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-3 sm:px-4 py-2 sm:py-3">
          <h3 className="text-base sm:text-lg font-semibold text-primary">Lista de Productos</h3>
          <span className="text-xs sm:text-sm text-muted">
            {productosFiltrados.length} producto{productosFiltrados.length !== 1 ? 's' : ''}
          </span>
        </div>
        <div className="overflow-x-auto -mx-4 sm:mx-0">
          <div className="inline-block min-w-full align-middle">
            <div className="overflow-hidden">
              <table className="w-full text-xs min-w-[800px]">
                <thead className="bg-surface-2 text-left text-[10px] uppercase tracking-wide text-muted">
                  <tr>
                    <th className="px-1.5 sm:px-2 py-1.5 sm:py-2">Código</th>
                    <th className="px-1.5 sm:px-2 py-1.5 sm:py-2">Producto</th>
                    <th className="px-1.5 sm:px-2 py-1.5 sm:py-2 hidden md:table-cell">Categoría</th>
                    <th className="px-1.5 sm:px-2 py-1.5 sm:py-2">Precio Unit.</th>
                    <th className="px-1.5 sm:px-2 py-1.5 sm:py-2">Stock</th>
                    <th className="px-1.5 sm:px-2 py-1.5 sm:py-2">Valor Total</th>
                    <th className="px-1.5 sm:px-2 py-1.5 sm:py-2">Estado</th>
                    <th className="px-1.5 sm:px-2 py-1.5 sm:py-2">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="px-1.5 sm:px-2 py-6 text-center text-xs text-muted">
                        <div className="flex flex-col items-center gap-2">
                          <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-primary" />
                          Cargando inventario...
                        </div>
                      </td>
                    </tr>
                  ) : error ? (
                    <tr>
                      <td colSpan={8} className="px-1.5 sm:px-2 py-6 text-center text-xs text-danger">
                        {error}
                      </td>
                    </tr>
                  ) : productosFiltrados.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-1.5 sm:px-2 py-6 text-center text-xs text-muted">
                        No se encontraron productos
                      </td>
                    </tr>
                  ) : (
                    productosFiltrados.map((producto) => {
                      const precio = Number(producto.precio);
                      const costo = producto.precioCompra != null ? Number(producto.precioCompra) : null;
                      const stock = Number(producto.stock);
                      const valorTotal = stock * precio;
                      return (
                        <tr key={producto.id} className="hover:bg-surface">
                          <td className="px-1.5 sm:px-2 py-1.5 sm:py-2">
                            <div className="flex flex-col gap-0.5">
                              <span className="inline-flex items-center rounded bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                                {producto.codigo || 'N/A'}
                              </span>
                              {producto.codigoBarras ? (
                                <span className="text-[10px] text-muted truncate max-w-[80px]">
                                  📊 {producto.codigoBarras}
                                </span>
                              ) : null}
                            </div>
                          </td>
                          <td className="px-1.5 sm:px-2 py-1.5 sm:py-2">
                            <p className="text-xs font-semibold text-ink truncate max-w-[120px]">{producto.nombre}</p>
                            {producto.descripcion ? (
                              <p className="mt-0.5 text-[10px] text-muted truncate max-w-[120px]">
                                {producto.descripcion.length > 30
                                  ? `${producto.descripcion.slice(0, 30)}...`
                                  : producto.descripcion}
                              </p>
                            ) : null}
                          </td>
                          <td className="px-1.5 sm:px-2 py-1.5 sm:py-2 hidden md:table-cell">
                            {(() => {
                              const categoriaProducto = producto.categoria;
                              if (!categoriaProducto) {
                                return (
                                  <span className="badge badge-warning text-[10px] px-1 py-0.5" title="Sin categoría asignada">
                                    Sin cat.
                                  </span>
                                );
                              }
                              // Buscar la categoría en la lista cargada para verificar si está activa
                              const categoriaEnLista = categorias.find(c => c.id === categoriaProducto.id);
                              const categoriaInactiva = categoriaEnLista ? !categoriaEnLista.activa : false;
                              const categoriaNoExiste = !categoriaEnLista;
                              
                              if (categoriaNoExiste) {
                                return (
                                  <span className="badge badge-danger text-[10px] px-1 py-0.5" title="Categoría no existe o fue eliminada">
                                    {categoriaProducto.nombre}
                                  </span>
                                );
                              }
                              if (categoriaInactiva) {
                                return (
                                  <span className="badge badge-warning text-[10px] px-1 py-0.5" title="Categoría inactiva">
                                    {categoriaProducto.nombre} ⚠️
                                  </span>
                                );
                              }
                              return (
                                <span className="badge badge-info text-[10px] px-1 py-0.5">
                                  {categoriaProducto.nombre}
                                </span>
                              );
                            })()}
                          </td>
                          <td className="px-1.5 sm:px-2 py-1.5 sm:py-2">
                            <div className="flex flex-col">
                              <span className="font-semibold text-primary text-xs whitespace-nowrap">
                                {formatCurrency(precio)}
                              </span>
                              {costo != null && (
                                <span className="text-[10px] text-muted whitespace-nowrap">
                                  Costo: {formatCurrency(costo)}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-1.5 sm:px-2 py-1.5 sm:py-2">
                            <span
                              className={`text-sm font-bold ${
                                stock === 0
                                  ? 'text-danger'
                                  : stock < STOCK_WARNING
                                  ? 'text-warning'
                                  : 'text-success'
                              }`}
                            >
                              {stock}
                            </span>
                          </td>
                          <td className="px-1.5 sm:px-2 py-1.5 sm:py-2">
                            <span className="font-semibold text-primary text-xs whitespace-nowrap">
                              {formatCurrency(valorTotal)}
                            </span>
                          </td>
                          <td className="px-1.5 sm:px-2 py-1.5 sm:py-2">{getEstadoBadge(stock)}</td>
                          <td className="px-1.5 sm:px-2 py-1.5 sm:py-2">
                            <div className="flex gap-1">
                              <button
                                className="btn btn-secondary btn-xs"
                                onClick={() => verDetalle(producto.id)}
                                title="Ver detalles"
                              >
                                👁️
                              </button>
                              <button
                                className="btn btn-primary btn-xs"
                                onClick={() => editarProducto(producto)}
                                title="Editar"
                              >
                                ✏️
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
        </div>
      </div>

      {selectedProducto ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setSelectedProducto(null)}
        >
          <div
            className="w-full max-w-3xl rounded-2xl bg-card p-6 shadow-soft"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border pb-4">
              <h3 className="text-lg font-semibold text-primary">📦 Detalles del Producto</h3>
              <button
                className="btn btn-outline btn-sm"
                onClick={() => setSelectedProducto(null)}
              >
                ✕
              </button>
            </div>

            <div className="mt-6 space-y-6">
              <div>
                <h4 className="text-xl font-semibold text-primary">
                  {selectedProducto.nombre}
                </h4>
                <p className="text-sm text-muted">
                  {selectedProducto.descripcion || 'Sin descripción'}
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="panel">
                  <p className="text-xs uppercase text-muted">Código</p>
                  <p className="mt-2 text-lg font-semibold text-ink">
                    {selectedProducto.codigo || 'N/A'}
                  </p>
                </div>
                <div className="panel">
                  <p className="text-xs uppercase text-muted">Código de Barras</p>
                  <p className="mt-2 text-lg font-semibold text-ink">
                    {selectedProducto.codigoBarras || 'N/A'}
                  </p>
                </div>
                <div className="panel">
                  <p className="text-xs uppercase text-muted">Categoría</p>
                  {(() => {
                    const categoriaProducto = selectedProducto.categoria;
                    if (!categoriaProducto) {
                      return (
                        <p className="mt-2 text-lg font-semibold text-warning">Sin categoría</p>
                      );
                    }
                    const categoriaEnLista = categorias.find(c => c.id === categoriaProducto.id);
                    const categoriaInactiva = categoriaEnLista ? !categoriaEnLista.activa : false;
                    const categoriaNoExiste = !categoriaEnLista;
                    
                    if (categoriaNoExiste) {
                      return (
                        <div className="mt-2">
                          <p className="text-lg font-semibold text-danger">
                            {categoriaProducto.nombre}
                          </p>
                          <p className="text-xs text-danger mt-1">⚠️ Categoría no existe o fue eliminada</p>
                        </div>
                      );
                    }
                    if (categoriaInactiva) {
                      return (
                        <div className="mt-2">
                          <p className="text-lg font-semibold text-warning">
                            {categoriaProducto.nombre}
                          </p>
                          <p className="text-xs text-warning mt-1">⚠️ Categoría inactiva</p>
                        </div>
                      );
                    }
                    return (
                      <p className="mt-2 text-lg font-semibold text-ink">
                        {categoriaProducto.nombre}
                      </p>
                    );
                  })()}
                </div>
                <div className="panel">
                  <p className="text-xs uppercase text-muted">Precio</p>
                  <p className="mt-2 text-lg font-semibold text-primary">
                    {formatCurrency(Number(selectedProducto.precio))}
                  </p>
                </div>
                <div className="panel">
                  <p className="text-xs uppercase text-muted">Stock Actual</p>
                  <p
                    className={`mt-2 text-2xl font-bold ${
                      Number(selectedProducto.stock) === 0
                        ? 'text-danger'
                        : Number(selectedProducto.stock) < STOCK_WARNING
                        ? 'text-warning'
                        : 'text-success'
                    }`}
                  >
                    {selectedProducto.stock}
                  </p>
                </div>
                <div className="panel">
                  <p className="text-xs uppercase text-muted">Valor Total</p>
                  <p className="mt-2 text-2xl font-bold text-primary">
                    {formatCurrency(
                      Number(selectedProducto.stock) * Number(selectedProducto.precio),
                    )}
                  </p>
                </div>
              </div>

              <button className="btn btn-primary w-full" onClick={() => editarProducto(selectedProducto)}>
                ✏️ Editar Producto
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {modalEditarOpen && productoEditando ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-3xl rounded-2xl bg-card p-4 sm:p-6 shadow-soft max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-border pb-3 sm:pb-4">
              <h3 className="text-base sm:text-lg font-semibold text-primary">✏️ Editar Producto</h3>
              <button className="btn btn-outline btn-sm" onClick={() => setModalEditarOpen(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={guardarProducto} className="mt-4 sm:mt-6 space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-ink">Nombre del Producto *</label>
                  <input
                    className="input-field text-sm"
                    value={formData.nombre}
                    onChange={(event) =>
                      setFormData((prev) => ({ ...prev, nombre: event.target.value }))
                    }
                    required
                    placeholder="Ej: Coca Cola 500ml"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-ink">Categoría *</label>
                  <select
                    className="select-field text-sm"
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
              <div className="grid gap-4 md:grid-cols-4">
                <div className="space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-ink">Código Interno</label>
                  <input
                    className="input-field text-sm"
                    value={formData.codigo}
                    onChange={(event) =>
                      setFormData((prev) => ({ ...prev, codigo: event.target.value }))
                    }
                    placeholder="Ej: COCA-500"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-ink">Código de Barras</label>
                  <input
                    className="input-field text-sm"
                    value={formData.codigoBarras}
                    onChange={(event) =>
                      setFormData((prev) => ({ ...prev, codigoBarras: event.target.value }))
                    }
                    placeholder="Ej: 7750123456789"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-ink">Precio Venta (S/) *</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    className="input-field text-sm"
                    value={formData.precio}
                    onChange={(event) =>
                      setFormData((prev) => ({ ...prev, precio: event.target.value }))
                    }
                    required
                    placeholder="0.00"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-ink">Precio Compra (S/)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    className="input-field text-sm"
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
                  <label className="text-xs sm:text-sm font-semibold text-ink">Stock *</label>
                  <input
                    type="number"
                    min={0}
                    className="input-field text-sm"
                    value={formData.stock}
                    onChange={(event) =>
                      setFormData((prev) => ({ ...prev, stock: event.target.value }))
                    }
                    required
                    placeholder="0"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="text-xs sm:text-sm font-semibold text-ink">Descripción</label>
                  <textarea
                    className="input-field min-h-[100px] text-sm"
                    value={formData.descripcion}
                    onChange={(event) =>
                      setFormData((prev) => ({ ...prev, descripcion: event.target.value }))
                    }
                    placeholder="Descripción del producto"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="submit" className="btn btn-success btn-sm sm:btn-md">
                  💾 Guardar Cambios
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm sm:btn-md"
                  onClick={() => setModalEditarOpen(false)}
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      <div className="fixed right-6 top-6 z-50 space-y-2">
        {toasts.map((toast) => {
          const colorMap: Record<ToastType, string> = {
            success: 'bg-success text-white',
            error: 'bg-danger text-white',
            info: 'bg-primary text-white',
          };

          return (
            <div
              key={toast.id}
              className={`max-w-xs rounded-xl px-4 py-3 text-sm shadow-soft ${colorMap[toast.type]}`}
            >
              {toast.message}
            </div>
          );
        })}
      </div>
    </section>
  );
}
