import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { inventarioApi, InventarioResumen } from '../api/inventario';
import { reportesApi } from '../api/reportes';
import ToastStack from '../components/ToastStack';
import { useToasts } from '../hooks/useToasts';

const formatCurrency = (value: number) =>
  `S/ ${value.toLocaleString('es-PE', { minimumFractionDigits: 2 })}`;

type ResumenVentas = {
  totalVentas: number;
  totalIngresos: number;
  totalProductos: number;
  ticketPromedio: number;
  totalClientes: number;
};

type TopProducto = {
  id: number;
  nombre: string;
  totalVendido: number;
  totalIngresos: number;
};

export default function DashboardPage() {
  const { toasts, showToast } = useToasts();
  const [loading, setLoading] = useState(true);
  const [resumenVentas, setResumenVentas] = useState<ResumenVentas>({
    totalVentas: 0,
    totalIngresos: 0,
    totalProductos: 0,
    ticketPromedio: 0,
    totalClientes: 0,
  });
  const [resumenInventario, setResumenInventario] = useState<InventarioResumen>({
    totalProductos: 0,
    totalStock: 0,
    valorTotal: 0,
    productosBajoStock: 0,
    productosSinStock: 0,
  });
  const [topProductos, setTopProductos] = useState<TopProducto[]>([]);

  // Estado para rastrear el día actual (para detectar cambios de día/mes)
  const [diaActual, setDiaActual] = useState(() => {
    const hoy = new Date();
    return hoy.getDate();
  });

  // Función auxiliar para calcular el rango del mes actual
  const calcularRangoMes = () => {
    const hoy = new Date();
    const inicio = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
    inicio.setHours(0, 0, 0, 0);
    // IMPORTANTE: Incluir TODO el día de hoy hasta las 23:59:59.999
    const fin = new Date(hoy);
    fin.setHours(23, 59, 59, 999);
    
    // Usar formato YYYY-MM-DD para las fechas
    const fechaInicio = inicio.toISOString().split('T')[0];
    const fechaFin = fin.toISOString().split('T')[0];
    
    return { fechaInicio, fechaFin, inicio, fin, hoy };
  };

  // Función para recargar dashboard
  const recargarDashboard = async () => {
    setLoading(true);
    try {
      // Calcular rango de fechas dinámicamente cada vez (para incluir ventas del día actual)
      // Esto asegura que cuando cambie de día o mes, automáticamente se actualice
      const { fechaInicio, fechaFin, inicio, fin, hoy } = calcularRangoMes();
      
      console.log('🔄 Dashboard - Recargando con fechas:');
      console.log('  - Fecha inicio (Date):', inicio.toISOString());
      console.log('  - Fecha fin (Date):', fin.toISOString());
      console.log('  - Fecha inicio (string):', fechaInicio);
      console.log('  - Fecha fin (string):', fechaFin);
      console.log('  - Hoy (Date):', hoy.toISOString());
      console.log('  - Mes actual:', hoy.getMonth() + 1, '/', hoy.getFullYear());
      
      const timestamp = new Date().getTime(); // Cache-busting
      const [inventario, ventas, top] = await Promise.all([
        inventarioApi.getCompleto(),
        reportesApi.ventasPeriodo(fechaInicio, fechaFin),
        reportesApi.productosMasVendidos(5, fechaInicio, fechaFin),
      ]);

      setResumenInventario(inventario.resumen);

      const resumen = ventas?.resumen || {};
      console.log('📊 Dashboard - Datos recibidos:');
      console.log('  - Rango de fechas:', fechaInicio, 'a', fechaFin);
      console.log('  - Resumen recibido (JSON):', JSON.stringify(resumen, null, 2));
      console.log('  - Ventas recibidas:', ventas?.ventas?.length || 0);
      console.log('  - Total ventas (cantidad):', resumen.totalVentas);
      console.log('  - Total ingresos (monto RAW):', resumen.totalIngresos);
      console.log('  - Total ingresos (tipo):', typeof resumen.totalIngresos);
      
      // Convertir valores con validación
      const totalIngresosNum = Number(resumen.totalIngresos || 0);
      const totalVentasNum = Number(resumen.totalVentas || 0);
      
      console.log('  - Total ingresos (convertido):', totalIngresosNum);
      console.log('  - Total ventas (convertido):', totalVentasNum);
      
      setResumenVentas({
        totalVentas: totalVentasNum, // Cantidad de ventas
        totalIngresos: totalIngresosNum, // Monto total
        totalProductos: Number(resumen.totalProductos || 0),
        ticketPromedio: Number(resumen.ticketPromedio || 0),
        totalClientes: Number(resumen.totalClientes || 0),
      });
      
      console.log('  - Estado actualizado - totalIngresos:', totalIngresosNum);

      const topList = (top || []).map((item: any) => ({
        id: Number(item.producto_id || item.id || 0),
        nombre: item.producto_nombre || item.nombre || 'Sin nombre',
        totalVendido: Number(item.totalVendido || item.totalCantidad || 0),
        totalIngresos: Number(item.totalIngresos || item.totalVentas || 0),
      }));
      setTopProductos(topList);
    } catch (error) {
      console.error('Error al cargar dashboard:', error);
      showToast('No se pudo cargar el resumen del dashboard', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Recargar al montar el componente
  useEffect(() => {
    recargarDashboard();
  }, []);

  // Detectar cambios de día/mes y recargar automáticamente
  useEffect(() => {
    const verificarCambioDia = () => {
      const hoy = new Date();
      const diaHoy = hoy.getDate();
      
      // Si cambió el día o el mes, recargar
      if (diaHoy !== diaActual) {
        console.log('📅 Dashboard - Cambio de día detectado, recargando...');
        setDiaActual(diaHoy);
        recargarDashboard();
      }
    };

    // Verificar cada minuto si cambió el día
    const intervalo = setInterval(verificarCambioDia, 60000); // Cada 60 segundos
    
    // También verificar cuando la página vuelve a estar visible
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        verificarCambioDia();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(intervalo);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [diaActual]);


  // Escuchar eventos de ventas y anulaciones para recargar automáticamente
  useEffect(() => {
    const handleVentaRealizada = () => {
      console.log('🔄 Dashboard - Venta realizada, recargando...');
      // Forzar recarga inmediata y luego otra después de un delay
      recargarDashboard();
      setTimeout(() => {
        console.log('🔄 Dashboard - Segunda recarga después de venta...');
        recargarDashboard();
      }, 1000);
    };

    const handleVentaAnulada = () => {
      console.log('🔄 Dashboard - Venta anulada, recargando...');
      // Forzar recarga inmediata y luego otra después de un delay
      recargarDashboard();
      setTimeout(() => {
        console.log('🔄 Dashboard - Segunda recarga después de anulación...');
        recargarDashboard();
      }, 1000);
    };

    window.addEventListener('venta-realizada', handleVentaRealizada);
    window.addEventListener('venta-anulada', handleVentaAnulada);

    return () => {
      window.removeEventListener('venta-realizada', handleVentaRealizada);
      window.removeEventListener('venta-anulada', handleVentaAnulada);
    };
  }, []);

  return (
    <section className="space-y-6">
      <div className="card flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="section-title">📊 Dashboard</h2>
          <p className="text-sm text-muted">
            Resumen general del sistema de ventas y control de inventario
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button 
            className="btn btn-secondary" 
            onClick={recargarDashboard}
            disabled={loading}
            title="Actualizar datos del dashboard"
          >
            {loading ? '⏳ Cargando...' : '🔄 Actualizar'}
          </button>
          <Link className="btn btn-primary" to="/ventas">
            💰 Ir a Ventas
          </Link>
          <Link className="btn btn-outline" to="/inventario">
            📦 Ver Inventario
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="card border-l-4 border-primary">
          <div className="flex items-start justify-between">
            <h3 className="text-sm font-semibold text-muted">Ventas del mes</h3>
            <span className="text-2xl">📈</span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-primary">
            {formatCurrency(resumenVentas.totalIngresos)}
          </p>
          <p className="mt-2 text-xs text-muted">{resumenVentas.totalVentas} ventas registradas</p>
        </div>
        <div className="card border-l-4 border-success">
          <div className="flex items-start justify-between">
            <h3 className="text-sm font-semibold text-muted">Ticket Promedio</h3>
            <span className="text-2xl">🎯</span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-primary">
            {formatCurrency(resumenVentas.ticketPromedio)}
          </p>
          <p className="mt-2 text-xs text-muted">{resumenVentas.totalClientes} clientes atendidos</p>
        </div>
        <div className="card border-l-4 border-warning">
          <div className="flex items-start justify-between">
            <h3 className="text-sm font-semibold text-muted">Productos en stock</h3>
            <span className="text-2xl">📦</span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-primary">
            {resumenInventario.totalProductos}
          </p>
          <p className="mt-2 text-xs text-muted">{resumenInventario.totalStock} unidades</p>
        </div>
        <div className="card border-l-4 border-danger">
          <div className="flex items-start justify-between">
            <h3 className="text-sm font-semibold text-muted">Alertas de stock</h3>
            <span className="text-2xl">⚠️</span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-primary">
            {resumenInventario.productosBajoStock}
          </p>
          <p className="mt-2 text-xs text-muted">{resumenInventario.productosSinStock} sin stock</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-6">
          <div className="card">
            <h3 className="text-lg font-semibold text-primary">🚀 Accesos rápidos</h3>
            <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <div className="rounded-2xl border border-border bg-surface p-5 shadow-soft">
                <div className="text-3xl">📦</div>
                <h4 className="mt-3 text-base font-semibold text-ink">Gestión de Inventario</h4>
                <p className="mt-2 text-sm text-muted">
                  Control completo de stock, productos y valorización.
                </p>
                <Link className="btn btn-primary mt-4" to="/inventario">
                  Ver Inventario
                </Link>
              </div>
              <div className="rounded-2xl border border-border bg-surface p-5 shadow-soft">
                <div className="text-3xl">🛍️</div>
                <h4 className="mt-3 text-base font-semibold text-ink">Gestión de Productos</h4>
                <p className="mt-2 text-sm text-muted">Administra productos, categorías y códigos.</p>
                <Link className="btn btn-primary mt-4" to="/productos">
                  Gestionar Productos
                </Link>
              </div>
              <div className="rounded-2xl border border-border bg-surface p-5 shadow-soft">
                <div className="text-3xl">📋</div>
                <h4 className="mt-3 text-base font-semibold text-ink">Kardex</h4>
                <p className="mt-2 text-sm text-muted">
                  Historial completo de movimientos de inventario.
                </p>
                <Link className="btn btn-primary mt-4" to="/kardex">
                  Ver Kardex
                </Link>
              </div>
              <div className="rounded-2xl border border-border bg-surface p-5 shadow-soft">
                <div className="text-3xl">💰</div>
                <h4 className="mt-3 text-base font-semibold text-ink">Punto de Venta</h4>
                <p className="mt-2 text-sm text-muted">
                  Realiza ventas rápidas con código de barras.
                </p>
                <Link className="btn btn-primary mt-4" to="/ventas">
                  Ir a Ventas
                </Link>
              </div>
              <div className="rounded-2xl border border-border bg-surface p-5 shadow-soft">
                <div className="text-3xl">👥</div>
                <h4 className="mt-3 text-base font-semibold text-ink">Gestión de Clientes</h4>
                <p className="mt-2 text-sm text-muted">Administra tu base de clientes.</p>
                <Link className="btn btn-primary mt-4" to="/clientes">
                  Gestionar Clientes
                </Link>
              </div>
              <div className="rounded-2xl border border-border bg-surface p-5 shadow-soft">
                <div className="text-3xl">📈</div>
                <h4 className="mt-3 text-base font-semibold text-ink">Reportes</h4>
                <p className="mt-2 text-sm text-muted">Visualiza reportes de ventas e inventario.</p>
                <Link className="btn btn-primary mt-4" to="/reportes">
                  Ver Reportes
                </Link>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-lg font-semibold text-primary">📊 Top productos vendidos</h3>
              <span className="text-sm text-muted">
                Periodo: {calcularRangoMes().fechaInicio} al {calcularRangoMes().fechaFin}
              </span>
            </div>
            <div className="mt-4 space-y-3">
              {loading ? (
                <div className="flex items-center gap-3 text-sm text-muted">
                  <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-primary" />
                  Cargando resumen...
                </div>
              ) : topProductos.length === 0 ? (
                <p className="text-sm text-muted">No hay datos de ventas aún.</p>
              ) : (
                topProductos.map((prod) => (
                  <div
                    key={prod.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-2 px-4 py-3"
                  >
                    <div>
                      <p className="font-semibold text-ink">{prod.nombre}</p>
                      <p className="text-xs text-muted">{prod.totalVendido} unidades</p>
                    </div>
                    <span className="text-sm font-semibold text-primary">
                      {formatCurrency(prod.totalIngresos)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card">
            <h3 className="text-lg font-semibold text-primary">📦 Resumen de Inventario</h3>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted">Valor total</span>
                <strong className="text-ink">{formatCurrency(resumenInventario.valorTotal || 0)}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Productos bajo stock</span>
                <strong className="text-warning">{resumenInventario.productosBajoStock}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Productos sin stock</span>
                <strong className="text-danger">{resumenInventario.productosSinStock}</strong>
              </div>
            </div>
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold text-primary">🎯 Indicadores Clave</h3>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted">Productos vendidos (mes)</span>
                <strong className="text-ink">{resumenVentas.totalProductos}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Clientes atendidos</span>
                <strong className="text-ink">{resumenVentas.totalClientes}</strong>
              </div>
              <div className="flex items-center justify-between border-t border-border pt-2">
                <span className="text-muted">Ventas totales</span>
                <strong className="text-primary">
                  {formatCurrency(resumenVentas.totalIngresos)}
                </strong>
              </div>
            </div>
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold text-primary">⚡ Atajos</h3>
            <div className="mt-4 space-y-2">
              <Link className="btn btn-primary w-full" to="/ventas">
                💳 Nueva Venta
              </Link>
              <Link className="btn btn-secondary w-full" to="/productos">
                ➕ Agregar Producto
              </Link>
              <Link className="btn btn-outline w-full" to="/kardex">
                📋 Ver Kardex
              </Link>
            </div>
          </div>
        </div>
      </div>

      <ToastStack toasts={toasts} />
    </section>
  );
}
