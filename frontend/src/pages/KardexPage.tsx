import { FormEvent, useEffect, useMemo, useState } from 'react';
import { kardexApi, KardexMovimiento, KardexResumen } from '../api/kardex';
import { productosApi, Producto } from '../api/productos';
import ToastStack from '../components/ToastStack';
import { useToasts } from '../hooks/useToasts';
import { exportacionApi } from '../api/exportacion';

const formatCurrency = (value: number) =>
  `S/ ${value.toLocaleString('es-PE', { minimumFractionDigits: 2 })}`;

const formatDateTime = (value: string) => {
  const fecha = new Date(value);
  const fechaStr = fecha.toLocaleDateString('es-PE', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const horaStr = fecha.toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return { fecha: fechaStr, hora: horaStr };
};

export default function KardexPage() {
  const { toasts, showToast } = useToasts();
  const [productos, setProductos] = useState<Producto[]>([]);
  const [movimientos, setMovimientos] = useState<KardexMovimiento[]>([]);
  const [resumen, setResumen] = useState<KardexResumen | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filtroProducto, setFiltroProducto] = useState('');
  const [filtroTipo, setFiltroTipo] = useState('');
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [formData, setFormData] = useState({
    productoId: '',
    tipo: '',
    cantidad: '',
    precioUnitario: '',
    motivo: '',
    referencia: '',
  });

  const establecerFechasPorDefecto = () => {
    const hoy = new Date();
    const haceUnMes = new Date();
    haceUnMes.setMonth(haceUnMes.getMonth() - 1);
    setFechaInicio(haceUnMes.toISOString().split('T')[0]);
    setFechaFin(hoy.toISOString().split('T')[0]);
  };

  const cargarProductos = async () => {
    try {
      const data = await productosApi.getAll();
      setProductos(data);
    } catch (err) {
      console.error('Error al cargar productos:', err);
    }
  };

  const cargarKardex = async () => {
    setLoading(true);
    setError(null);

    try {
      const params: Record<string, string> = {
        resumen: 'true',
      };
      if (filtroProducto) params.productoId = filtroProducto;
      if (fechaInicio) params.fechaInicio = fechaInicio;
      if (fechaFin) params.fechaFin = fechaFin;

      const data = await kardexApi.getAll(params);

      if (Array.isArray(data)) {
        setMovimientos(data);
        setResumen(null);
      } else {
        setMovimientos(data.movimientos ?? []);
        setResumen(data.resumen ?? null);
      }
    } catch (err) {
      console.error('Error al cargar kardex:', err);
      setError('Error al cargar el kardex. Por favor, intente nuevamente.');
      showToast('❌ Error al cargar el kardex', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    establecerFechasPorDefecto();
    cargarProductos();
  }, []);

  useEffect(() => {
    if (!fechaInicio || !fechaFin) return;
    cargarKardex();
  }, [filtroProducto, fechaInicio, fechaFin]);

  const movimientosFiltrados = useMemo(() => {
    if (!filtroTipo) return movimientos;
    return movimientos.filter((mov) => mov.tipo === filtroTipo);
  }, [movimientos, filtroTipo]);

  const limpiarFiltros = () => {
    setFiltroProducto('');
    setFiltroTipo('');
    establecerFechasPorDefecto();
  };

  const handleFormChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const selectedProducto = productos.find(
    (producto) => producto.id === Number(formData.productoId),
  );

  const crearMovimiento = async (event: FormEvent) => {
    event.preventDefault();

    if (!formData.productoId || !formData.tipo || !formData.cantidad) {
      showToast('Completa los campos obligatorios', 'error');
      return;
    }

    try {
      await kardexApi.create({
        productoId: Number(formData.productoId),
        tipo: formData.tipo as 'ENTRADA' | 'SALIDA' | 'AJUSTE',
        cantidad: Number(formData.cantidad),
        precioUnitario: formData.precioUnitario
          ? Number(formData.precioUnitario)
          : undefined,
        motivo: formData.motivo || undefined,
        referencia: formData.referencia || undefined,
      });

      showToast('✅ Movimiento registrado exitosamente', 'success');
      setFormData({
        productoId: '',
        tipo: '',
        cantidad: '',
        precioUnitario: '',
        motivo: '',
        referencia: '',
      });
      await cargarKardex();
      await cargarProductos();
    } catch (err: any) {
      console.error('Error al crear movimiento:', err);
      showToast(`❌ Error: ${err?.message ?? 'Error al crear movimiento'}`, 'error');
    }
  };

  const exportarKardex = async () => {
    try {
      showToast('Generando archivo Excel...', 'info');
      const fechaInicioStr = fechaInicio || undefined;
      const fechaFinStr = fechaFin || undefined;
      const productoIdNum = filtroProducto ? Number(filtroProducto) : undefined;
      
      await exportacionApi.exportarKardex(fechaInicioStr, fechaFinStr, productoIdNum);
      showToast('✅ Kardex exportado exitosamente a Excel', 'success');
    } catch (error: any) {
      console.error('Error al exportar kardex:', error);
      showToast(`❌ Error: ${error?.message ?? 'Error al exportar kardex'}`, 'error');
    }
  };

  const getTipoBadge = (tipo: string) => {
    if (tipo === 'ENTRADA') return <span className="badge badge-success text-xs">📥</span>;
    if (tipo === 'SALIDA') return <span className="badge badge-danger text-xs">📤</span>;
    if (tipo === 'AJUSTE') return <span className="badge badge-info text-xs">⚙️</span>;
    return tipo;
  };

  return (
    <section className="space-y-6">
      <div className="card flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="section-title">📋 Kardex de Inventario</h2>
          <p className="text-sm text-muted">
            Historial completo de movimientos de inventario
          </p>
        </div>
        <button className="btn btn-primary" onClick={cargarKardex}>
          🔄 Actualizar
        </button>
      </div>

      {resumen ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          <div className="card border-l-4 border-info">
            <div className="flex items-start justify-between">
              <h3 className="text-sm font-semibold text-muted">Total Movimientos</h3>
              <span className="text-2xl">📊</span>
            </div>
            <p className="mt-3 text-3xl font-extrabold text-primary">
              {resumen.totalMovimientos ?? 0}
            </p>
            <p className="mt-2 text-xs text-muted">Registros totales</p>
          </div>
          <div className="card border-l-4 border-success">
            <div className="flex items-start justify-between">
              <h3 className="text-sm font-semibold text-muted">Total Entradas</h3>
              <span className="text-2xl">📥</span>
            </div>
            <p className="mt-3 text-3xl font-extrabold text-primary">
              {resumen.totalEntradas ?? 0}
            </p>
            <p className="mt-2 text-xs text-muted">Unidades ingresadas</p>
          </div>
          <div className="card border-l-4 border-danger">
            <div className="flex items-start justify-between">
              <h3 className="text-sm font-semibold text-muted">Total Salidas</h3>
              <span className="text-2xl">📤</span>
            </div>
            <p className="mt-3 text-3xl font-extrabold text-primary">
              {resumen.totalSalidas ?? 0}
            </p>
            <p className="mt-2 text-xs text-muted">Unidades salidas</p>
          </div>
          <div className="card border-l-4 border-primary">
            <div className="flex items-start justify-between">
              <h3 className="text-sm font-semibold text-muted">Valor Entradas</h3>
              <span className="text-2xl">💰</span>
            </div>
            <p className="mt-3 text-2xl font-extrabold text-primary">
              {formatCurrency(Number(resumen.valorTotalEntradas ?? 0))}
            </p>
            <p className="mt-2 text-xs text-muted">Valor total ingresado</p>
          </div>
          <div className="card border-l-4 border-secondary">
            <div className="flex items-start justify-between">
              <h3 className="text-sm font-semibold text-muted">Valor Salidas</h3>
              <span className="text-2xl">💸</span>
            </div>
            <p className="mt-3 text-2xl font-extrabold text-primary">
              {formatCurrency(Number(resumen.valorTotalSalidas ?? 0))}
            </p>
            <p className="mt-2 text-xs text-muted">Valor total salido</p>
          </div>
        </div>
      ) : null}

      <div className="card space-y-4">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5 xl:items-end">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-ink">Producto</label>
            <select
              className="select-field"
              value={filtroProducto}
              onChange={(event) => setFiltroProducto(event.target.value)}
            >
              <option value="">Todos los productos</option>
              {productos.map((producto) => (
                <option key={producto.id} value={producto.id}>
                  {producto.codigo ? `${producto.codigo} - ` : ''}
                  {producto.nombre}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-ink">Fecha Inicio</label>
            <input
              type="date"
              className="input-field"
              value={fechaInicio}
              onChange={(event) => setFechaInicio(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-ink">Fecha Fin</label>
            <input
              type="date"
              className="input-field"
              value={fechaFin}
              onChange={(event) => setFechaFin(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-ink">Tipo de Movimiento</label>
            <select
              className="select-field"
              value={filtroTipo}
              onChange={(event) => setFiltroTipo(event.target.value)}
            >
              <option value="">Todos los tipos</option>
              <option value="ENTRADA">📥 Entrada</option>
              <option value="SALIDA">📤 Salida</option>
              <option value="AJUSTE">⚙️ Ajuste</option>
            </select>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-secondary" onClick={limpiarFiltros}>
              🔄 Limpiar
            </button>
            <button className="btn btn-primary" onClick={exportarKardex}>
              📥 Exportar
            </button>
          </div>
        </div>
      </div>

      <div className="card p-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 sm:px-4 py-2 sm:py-3">
          <h3 className="text-sm sm:text-base font-semibold text-primary">Historial de Movimientos</h3>
          <span className="text-xs sm:text-sm text-muted">
            {movimientosFiltrados.length} movimiento
            {movimientosFiltrados.length !== 1 ? 's' : ''}
          </span>
        </div>
        <div className="overflow-x-auto -mx-2 sm:-mx-4 lg:mx-0">
          <div className="inline-block min-w-full align-middle">
            <div className="overflow-hidden">
              <table className="w-full text-xs min-w-[900px]">
                <thead className="bg-surface-2 text-left text-xs uppercase tracking-wide text-muted">
                  <tr>
                    <th className="px-1.5 sm:px-2 py-1.5 sm:py-2">Fecha/Hora</th>
                    <th className="px-1.5 sm:px-2 py-1.5 sm:py-2">Producto</th>
                    <th className="px-1.5 sm:px-2 py-1.5 sm:py-2">Tipo</th>
                    <th className="px-1.5 sm:px-2 py-1.5 sm:py-2">Cantidad</th>
                    <th className="px-1.5 sm:px-2 py-1.5 sm:py-2">Stock Ant.</th>
                    <th className="px-1.5 sm:px-2 py-1.5 sm:py-2">Stock Nuevo</th>
                    <th className="px-1.5 sm:px-2 py-1.5 sm:py-2">Precio Unit.</th>
                    <th className="px-1.5 sm:px-2 py-1.5 sm:py-2 hidden lg:table-cell">Motivo</th>
                    <th className="px-1.5 sm:px-2 py-1.5 sm:py-2 hidden lg:table-cell">Referencia</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {loading ? (
                    <tr>
                      <td colSpan={9} className="px-1.5 sm:px-2 py-4 sm:py-6 text-center text-xs text-muted">
                        <div className="flex flex-col items-center gap-2">
                          <div className="h-5 w-5 sm:h-6 sm:w-6 animate-spin rounded-full border-4 border-border border-t-primary" />
                          <span>Cargando kardex...</span>
                        </div>
                      </td>
                    </tr>
                  ) : error ? (
                    <tr>
                      <td colSpan={9} className="px-1.5 sm:px-2 py-4 sm:py-6 text-center text-xs text-danger">
                        {error}
                      </td>
                    </tr>
                  ) : movimientosFiltrados.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-1.5 sm:px-2 py-4 sm:py-6 text-center text-xs text-muted">
                        No se encontraron movimientos
                      </td>
                    </tr>
                  ) : (
                    movimientosFiltrados.map((movimiento) => {
                      const fechaHora = formatDateTime(movimiento.fecha);
                      return (
                        <tr key={movimiento.id} className="hover:bg-surface">
                          <td className="px-1.5 sm:px-2 py-1.5 sm:py-2">
                            <div className="flex flex-col">
                              <span className="text-xs">{fechaHora.fecha}</span>
                              <span className="text-[10px] text-muted">{fechaHora.hora}</span>
                            </div>
                          </td>
                          <td className="px-1.5 sm:px-2 py-1.5 sm:py-2">
                            <div className="flex flex-col gap-0.5">
                              <p className="text-xs font-semibold text-ink truncate">
                                {movimiento.producto?.nombre ?? '-'}
                              </p>
                              {movimiento.producto?.codigo ? (
                                <span className="inline-flex rounded bg-surface px-1 py-0.5 text-[10px] text-muted">
                                  {movimiento.producto.codigo}
                                </span>
                              ) : null}
                            </div>
                          </td>
                          <td className="px-1.5 sm:px-2 py-1.5 sm:py-2">{getTipoBadge(movimiento.tipo)}</td>
                          <td className="px-1.5 sm:px-2 py-1.5 sm:py-2">
                            <span className="text-xs font-semibold text-ink">
                              {movimiento.cantidad}
                            </span>
                          </td>
                          <td className="px-1.5 sm:px-2 py-1.5 sm:py-2 text-xs text-muted">{movimiento.stockAnterior}</td>
                          <td className="px-1.5 sm:px-2 py-1.5 sm:py-2 text-xs font-semibold text-primary">
                            {movimiento.stockNuevo}
                          </td>
                          <td className="px-1.5 sm:px-2 py-1.5 sm:py-2 text-xs text-muted whitespace-nowrap">
                            {movimiento.precioUnitario
                              ? formatCurrency(Number(movimiento.precioUnitario))
                              : '-'}
                          </td>
                          <td className="px-1.5 sm:px-2 py-1.5 sm:py-2 text-[10px] sm:text-xs text-muted hidden lg:table-cell truncate">
                            {movimiento.motivo || '-'}
                          </td>
                          <td className="px-1.5 sm:px-2 py-1.5 sm:py-2 hidden lg:table-cell">
                            <span className="rounded bg-surface px-1 py-0.5 text-[10px] text-muted truncate">
                              {movimiento.referencia || '-'}
                            </span>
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

      <ToastStack toasts={toasts} />
    </section>
  );
}
