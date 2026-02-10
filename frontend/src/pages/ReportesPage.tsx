import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Chart from 'chart.js/auto';
import { reportesApi } from '../api/reportes';
import { exportacionApi } from '../api/exportacion';
import { ventasApi, type VentaResponse } from '../api/ventas';
import ToastStack from '../components/ToastStack';
import { useToasts } from '../hooks/useToasts';

const formatCurrency = (value: number) =>
  `S/ ${value.toLocaleString('es-PE', { minimumFractionDigits: 2 })}`;

export default function ReportesPage() {
  const { toasts, showToast } = useToasts();
  const chartRef = useRef<HTMLCanvasElement | null>(null);
  const chartInstanceRef = useRef<Chart | null>(null);

  // Función para calcular fechas del mes actual (siempre incluye todo el día de hoy)
  const obtenerFechasMesActual = () => {
    const hoy = new Date();
    const inicio = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
    inicio.setHours(0, 0, 0, 0);
    // IMPORTANTE: Incluir TODO el día de hoy hasta las 23:59:59.999
    const fin = new Date(hoy);
    fin.setHours(23, 59, 59, 999);
    return {
      inicio: inicio.toISOString().split('T')[0],
      fin: fin.toISOString().split('T')[0],
    };
  };

  const fechasIniciales = obtenerFechasMesActual();
  const [fechaInicio, setFechaInicio] = useState(fechasIniciales.inicio);
  const [fechaFin, setFechaFin] = useState(fechasIniciales.fin);
  
  // Estado para rastrear el día actual (para detectar cambios de día/mes)
  const [diaActual, setDiaActual] = useState(() => {
    const hoy = new Date();
    return hoy.getDate();
  });
  const [tipoReporte, setTipoReporte] = useState('ventas');
  const [loading, setLoading] = useState(false);

  const [tituloGrafico, setTituloGrafico] = useState('📊 Ventas por Día');
  const [tituloTabla, setTituloTabla] = useState('📋 Detalle de Ventas');

  const [resumen, setResumen] = useState({
    totalVentas: 0,
    totalProductos: 0,
    totalClientes: 0,
    promedioVenta: 0,
  });

  const [tableHeaders, setTableHeaders] = useState<string[]>([]);
  const [tableRows, setTableRows] = useState<Array<{ key: string; cells: ReactNode[] }>>([]);
  const [exportRows, setExportRows] = useState<string[][]>([]);
  const [topProductos, setTopProductos] = useState<
    Array<{ nombre: string; cantidad: number; total: number }>
  >([]);
  const [chartConfig, setChartConfig] = useState<any>(null);
  
  // Modal de detalle de factura
  const [modalFactura, setModalFactura] = useState<{
    open: boolean;
    venta: VentaResponse | null;
    loading: boolean;
  }>({
    open: false,
    venta: null,
    loading: false,
  });

  // Modal de anulación
  const [modalAnular, setModalAnular] = useState<{
    open: boolean;
    ventaId: number | null;
    motivo: string;
  }>({
    open: false,
    ventaId: null,
    motivo: '',
  });

  const verDetalleFactura = async (ventaId: number) => {
    setModalFactura({ open: true, venta: null, loading: true });
    try {
      const venta = await ventasApi.getById(ventaId);
      setModalFactura({ open: true, venta, loading: false });
    } catch (error: any) {
      showToast(`Error al cargar detalle: ${error?.message || 'Error desconocido'}`, 'error');
      setModalFactura({ open: false, venta: null, loading: false });
    }
  };

  const abrirModalAnular = (ventaId: number) => {
    setModalAnular({ open: true, ventaId, motivo: '' });
  };

  const confirmarAnular = async () => {
    if (!modalAnular.ventaId) {
      showToast('❌ Error: No se pudo identificar la venta a anular', 'error');
      return;
    }

    // Validar motivo si se proporciona
    if (modalAnular.motivo && modalAnular.motivo.trim().length > 500) {
      showToast('❌ El motivo de anulación no puede exceder 500 caracteres', 'error');
      return;
    }

    try {
      showToast('⏳ Anulando venta y revirtiendo inventario...', 'info');
      
      const ventaAnulada = await ventasApi.anular(
        modalAnular.ventaId,
        modalAnular.motivo?.trim() || undefined,
      );

      // Verificar que la venta se anuló correctamente
      if (ventaAnulada?.estado === 'ANULADA') {
        showToast(
          '✅ Venta anulada exitosamente. Todos los productos han sido revertidos al inventario.',
          'success',
        );
        setModalAnular({ open: false, ventaId: null, motivo: '' });
        setModalFactura({ open: false, venta: null, loading: false });
        
        // Forzar recarga inmediata del reporte para reflejar los cambios
        // Usar un pequeño delay para asegurar que la BD se actualizó
        setTimeout(async () => {
          try {
            // Forzar recarga limpiando el estado primero
            setResumen({
              totalVentas: 0,
              totalProductos: 0,
              totalClientes: 0,
              promedioVenta: 0,
            });
            // Recargar reportes
            await cargarReportes();
            
            // Notificar a otras páginas (Dashboard, Caja) que se anuló una venta
            window.dispatchEvent(new CustomEvent('venta-anulada', { detail: { ventaId: modalAnular.ventaId } }));
          } catch (error) {
            console.error('Error al recargar reportes después de anular:', error);
          }
        }, 300);
      } else {
        showToast(
          '⚠️ La venta fue procesada, pero el estado no se actualizó correctamente. Por favor, verifica.',
          'warning',
        );
      }
    } catch (error: any) {
      console.error('Error al anular venta:', error);
      
      // Mensajes de error más específicos
      let mensajeError = 'Error desconocido al anular la venta';
      
      if (error?.message) {
        const errorMsg = error.message.toLowerCase();
        
        if (errorMsg.includes('ya está anulada')) {
          mensajeError = 'Esta venta ya está anulada. No se puede anular nuevamente.';
        } else if (errorMsg.includes('no encontrada')) {
          mensajeError = 'La venta no fue encontrada. Puede que haya sido eliminada.';
        } else if (errorMsg.includes('producto') && errorMsg.includes('no encontrado')) {
          mensajeError =
            'Uno o más productos de esta venta ya no existen. No se puede revertir el inventario.';
        } else if (errorMsg.includes('detalles')) {
          mensajeError =
            'La venta no tiene detalles válidos. No se puede anular una venta sin productos.';
        } else if (errorMsg.includes('stock')) {
          mensajeError =
            'Error al revertir el stock. Por favor, verifica el inventario manualmente.';
        } else if (errorMsg.includes('transacción') || errorMsg.includes('transaction')) {
          mensajeError =
            'Error en la transacción. La operación fue cancelada. Por favor, intenta nuevamente.';
        } else if (errorMsg.includes('conexión') || errorMsg.includes('connection')) {
          mensajeError =
            'Error de conexión con el servidor. Por favor, verifica tu conexión e intenta nuevamente.';
        } else {
          mensajeError = `Error al anular venta: ${error.message}`;
        }
      } else if (error?.response?.data?.message) {
        mensajeError = error.response.data.message;
      } else if (typeof error === 'string') {
        mensajeError = error;
      }

      showToast(`❌ ${mensajeError}`, 'error');
    }
  };

  const imprimirFactura = (venta: VentaResponse) => {
    const fecha = new Date(venta.createdAt).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    const clienteNombre = venta.cliente
      ? `${venta.cliente.nombre} ${venta.cliente.apellido || ''}`.trim()
      : 'Cliente General';

    const detallesHTML = venta.detalles
      ? venta.detalles
          .map(
            (detalle) => `
      <tr>
        <td style="padding: 8px; border-bottom: 1px solid #ddd;">${detalle.producto?.nombre || 'Producto eliminado'}</td>
        <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: center;">${detalle.cantidad}</td>
        <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">${formatCurrency(Number(detalle.precioUnitario))}</td>
        <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right; font-weight: bold;">${formatCurrency(Number(detalle.subtotal))}</td>
      </tr>
    `,
          )
          .join('')
      : '<tr><td colspan="4" style="padding: 8px; text-align: center;">No hay detalles disponibles</td></tr>';

    const pagosHTML = venta.pagos
      ? venta.pagos
          .map(
            (pago) => `
      <div style="display: flex; justify-content: space-between; padding: 8px; background: #f5f5f5; margin-bottom: 4px; border-radius: 4px;">
        <span style="font-weight: bold;">${pago.metodoPago}</span>
        <span style="font-weight: bold; color: #2563eb;">${formatCurrency(Number(pago.monto))}</span>
        ${pago.referencia ? `<span style="font-size: 0.85em; color: #666;">Ref: ${pago.referencia}</span>` : ''}
      </div>
    `,
          )
          .join('')
      : '';

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Factura ${venta.numeroFactura}</title>
  <style>
    @media print {
      body { margin: 0; padding: 20px; }
      .no-print { display: none; }
    }
    body {
      font-family: Arial, sans-serif;
      max-width: 800px;
      margin: 0 auto;
      padding: 20px;
      color: #333;
    }
    .header {
      border-bottom: 2px solid #2563eb;
      padding-bottom: 20px;
      margin-bottom: 20px;
    }
    .header h1 {
      color: #2563eb;
      margin: 0;
      font-size: 24px;
    }
    .info-row {
      display: flex;
      justify-content: space-between;
      margin-bottom: 20px;
    }
    .cliente-box {
      background: #f5f5f5;
      padding: 15px;
      border-radius: 8px;
      margin-bottom: 20px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 20px;
    }
    th {
      background: #2563eb;
      color: white;
      padding: 12px;
      text-align: left;
      font-weight: bold;
    }
    td {
      padding: 8px;
      border-bottom: 1px solid #ddd;
    }
    .totales {
      text-align: right;
      margin-top: 20px;
    }
    .total-row {
      display: flex;
      justify-content: space-between;
      padding: 8px 0;
      border-top: 1px solid #ddd;
    }
    .total-final {
      font-size: 18px;
      font-weight: bold;
      color: #2563eb;
      border-top: 2px solid #2563eb;
      padding-top: 10px;
      margin-top: 10px;
    }
    .footer {
      margin-top: 40px;
      padding-top: 20px;
      border-top: 1px solid #ddd;
      text-align: center;
      color: #666;
      font-size: 12px;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>🧾 FACTURA</h1>
    <div class="info-row">
      <div>
        <strong>Número:</strong> ${venta.numeroFactura}
      </div>
      <div>
        <strong>Fecha:</strong> ${fecha}
      </div>
    </div>
  </div>

  ${venta.cliente ? `
  <div class="cliente-box">
    <strong>Cliente:</strong><br>
    ${clienteNombre}<br>
    ${venta.cliente.telefono ? `Tel: ${venta.cliente.telefono}<br>` : ''}
    ${venta.cliente.email ? `Email: ${venta.cliente.email}<br>` : ''}
    ${venta.cliente.direccion ? `Dirección: ${venta.cliente.direccion}` : ''}
  </div>
  ` : ''}

  <table>
    <thead>
      <tr>
        <th>Producto</th>
        <th style="text-align: center;">Cantidad</th>
        <th style="text-align: right;">Precio Unit.</th>
        <th style="text-align: right;">Subtotal</th>
      </tr>
    </thead>
    <tbody>
      ${detallesHTML}
    </tbody>
  </table>

  <div class="totales">
    <div class="total-row">
      <span>Subtotal:</span>
      <span>${formatCurrency(Number(venta.subtotal))}</span>
    </div>
    <div class="total-row">
      <span>IGV (18%):</span>
      <span>${formatCurrency(Number(venta.impuesto))}</span>
    </div>
    <div class="total-row total-final">
      <span>TOTAL:</span>
      <span>${formatCurrency(Number(venta.total))}</span>
    </div>
  </div>

  ${pagosHTML ? `
  <div style="margin-top: 30px;">
    <h3 style="margin-bottom: 10px; color: #2563eb;">Métodos de Pago</h3>
    ${pagosHTML}
  </div>
  ` : ''}

  ${venta.observaciones ? `
  <div style="margin-top: 30px; padding: 15px; background: #f5f5f5; border-radius: 8px;">
    <strong>Observaciones:</strong><br>
    ${venta.observaciones}
  </div>
  ` : ''}

  <div class="footer">
    <p>Gracias por su compra</p>
    <p>Documento generado el ${new Date().toLocaleDateString('es-ES')}</p>
  </div>
</body>
</html>
    `;

    const ventanaImpresion = window.open('', '_blank');
    if (ventanaImpresion) {
      ventanaImpresion.document.write(html);
      ventanaImpresion.document.close();
      ventanaImpresion.onload = () => {
        setTimeout(() => {
          ventanaImpresion.print();
          // Cerrar la ventana después de imprimir (opcional)
          // ventanaImpresion.close();
        }, 250);
      };
    }
  };

  // Las fechas ya se inicializan arriba con el mes actual, no necesitamos este useEffect

  const cargarTopProductos = async (inicio: string, fin: string) => {
    try {
      const productos = await reportesApi.productosMasVendidos(5, inicio, fin);
      const lista = (productos || []).map((prod: any) => ({
        nombre: prod.producto_nombre || prod.nombre || 'Sin nombre',
        cantidad: Number(prod.totalCantidad || prod.totalVendido || 0),
        total: Number(prod.totalVentas || prod.totalIngresos || 0),
      }));
      setTopProductos(lista);
    } catch (error) {
      console.error('Error al cargar top productos:', error);
    }
  };

  const cargarReportes = async () => {
    if (!fechaInicio || !fechaFin) {
      showToast('Por favor seleccione un rango de fechas', 'error');
      return;
    }

    setLoading(true);

    try {
      if (tipoReporte === 'ventas') {
        const data = await reportesApi.ventasPeriodo(fechaInicio, fechaFin);
        console.log('📊 Datos recibidos del backend:', data);
        console.log('📊 Resumen recibido:', data?.resumen);
        console.log('📊 Ventas recibidas:', data?.ventas?.length, 'ventas');
        console.log('📊 Ventas anuladas en datos:', data?.ventas?.filter((v: any) => v.estado === 'ANULADA').length);
        
        const resumenData = data?.resumen ?? {};
        // IMPORTANTE: totalIngresos es el monto (S/ X.XX), totalVentas es la cantidad
        const totalIngresos = Number(resumenData.totalIngresos || 0);
        const cantidadVentas = Number(resumenData.totalVentas || 0);
        console.log('📊 Resumen recibido:', {
          totalIngresos,
          cantidadVentas,
          totalProductos: resumenData.totalProductos,
          totalClientes: resumenData.totalClientes,
          ticketPromedio: resumenData.ticketPromedio,
        });
        
        setResumen({
          totalVentas: totalIngresos, // Monto total (S/ X.XX) - esto es lo que se muestra en "Total Ventas"
          totalProductos: Number(resumenData.totalProductos || 0),
          totalClientes: Number(resumenData.totalClientes || 0),
          promedioVenta: Number(resumenData.ticketPromedio || 0),
        });

        // Destruir gráfico anterior si existe
        if (chartInstanceRef.current) {
          chartInstanceRef.current.destroy();
          chartInstanceRef.current = null;
        }

        console.log('📈 ventasPorDia:', data?.ventasPorDia);
        console.log('📈 Es array?', Array.isArray(data?.ventasPorDia));
        console.log('📈 Longitud:', data?.ventasPorDia?.length);

        if (Array.isArray(data?.ventasPorDia) && data.ventasPorDia.length > 0) {
          const labels = data.ventasPorDia.map((d: any) => {
            const fecha = new Date(d.fecha);
            return fecha.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
          });
          const montos = data.ventasPorDia.map((d: any) => Number(d.monto || 0));

          console.log('📊 Labels generados:', labels);
          console.log('📊 Montos generados:', montos);

          const config = {
            type: 'line' as const,
            data: {
              labels,
              datasets: [
                {
                  label: 'Ventas (S/)',
                  data: montos,
                  borderColor: '#2563eb',
                  backgroundColor: 'rgba(37,99,235,0.15)',
                  tension: 0.4,
                  fill: true,
                },
              ],
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                legend: { display: true },
                tooltip: {
                  callbacks: {
                    label: (context: any) => `S/ ${context.parsed.y.toFixed(2)}`,
                  },
                },
              },
              scales: {
                y: {
                  beginAtZero: true,
                  ticks: {
                    callback: (value: number) => `S/ ${value.toFixed(0)}`,
                  },
                },
              },
            },
          };

          console.log('📊 Config del gráfico:', config);
          setChartConfig(config);
        } else {
          // Si no hay datos, establecer chartConfig a null para mostrar mensaje
          setChartConfig(null);
          console.warn('⚠️ No hay datos de ventas por día. Datos recibidos:', data);
          if (data?.ventas && data.ventas.length > 0) {
            console.warn('⚠️ Hay ventas pero no ventasPorDia. Posible error en el backend.');
          }
        }

        await cargarTopProductos(fechaInicio, fechaFin);

        const ventas = data?.ventas || [];
        
        // Filtrar ventas adicionalmente en el frontend para asegurar que estén en el rango correcto
        // Esto es una doble verificación por si el backend tiene problemas de zona horaria
        const fechaInicioDate = new Date(fechaInicio + 'T00:00:00');
        const fechaFinDate = new Date(fechaFin + 'T23:59:59.999');
        fechaInicioDate.setHours(0, 0, 0, 0);
        fechaFinDate.setHours(23, 59, 59, 999);
        
        const ventasFiltradas = ventas.filter((venta: any) => {
          const fechaVenta = new Date(venta.createdAt);
          const fechaVentaSolo = new Date(fechaVenta.getFullYear(), fechaVenta.getMonth(), fechaVenta.getDate());
          const fechaInicioSolo = new Date(fechaInicioDate.getFullYear(), fechaInicioDate.getMonth(), fechaInicioDate.getDate());
          const fechaFinSolo = new Date(fechaFinDate.getFullYear(), fechaFinDate.getMonth(), fechaFinDate.getDate());
          
          const dentroDelRango = fechaVentaSolo >= fechaInicioSolo && fechaVentaSolo <= fechaFinSolo;
          
          if (!dentroDelRango) {
            console.warn(`⚠️ Venta ${venta.numeroFactura} (${fechaVenta.toLocaleDateString()}) fuera del rango ${fechaInicio} a ${fechaFin}`);
          }
          
          return dentroDelRango;
        });
        
        // Ordenar ventas por fecha descendente (más recientes primero) para asegurar orden correcto
        const ventasOrdenadas = [...ventasFiltradas].sort((a: any, b: any) => {
          const fechaA = new Date(a.createdAt).getTime();
          const fechaB = new Date(b.createdAt).getTime();
          return fechaB - fechaA; // Orden descendente
        });
        
        console.log('📊 Ventas recibidas del backend:', ventas.length);
        console.log('📊 Ventas después de filtro frontend:', ventasFiltradas.length);
        console.log('📊 Ventas ordenadas:', ventasOrdenadas.length);
        console.log('📊 Rango de fechas filtrado:', fechaInicio, 'a', fechaFin);
        if (ventasOrdenadas.length > 0) {
          const primera = new Date(ventasOrdenadas[0].createdAt);
          const ultima = new Date(ventasOrdenadas[ventasOrdenadas.length - 1].createdAt);
          console.log('📊 Primera venta:', ventasOrdenadas[0].numeroFactura, primera.toLocaleDateString());
          console.log('📊 Última venta:', ventasOrdenadas[ventasOrdenadas.length - 1].numeroFactura, ultima.toLocaleDateString());
        }
        
        setTituloGrafico('📊 Ventas por Día');
        setTituloTabla('📋 Detalle de Ventas');
        setTableHeaders(['Fecha', 'N° Factura', 'Cliente', 'Productos', 'Total', 'Método Pago', 'Estado', 'Acciones']);
        setTableRows(
          ventasOrdenadas.map((venta: any) => {
            const fechaDate = new Date(venta.createdAt);
            const fechaStr = fechaDate.toLocaleDateString('es-ES', {
              year: 'numeric',
              month: '2-digit',
              day: '2-digit',
            });
            const horaStr = fechaDate.toLocaleTimeString('es-ES', {
              hour: '2-digit',
              minute: '2-digit',
            });
            const cliente = venta.cliente
              ? `${venta.cliente.nombre} ${venta.cliente.apellido || ''}`.trim()
              : 'Cliente General';
            const productos = venta.detalles ? venta.detalles.length : 0;
            const total = Number(venta.total || 0);

            const ventaAnulada = venta.estado === 'ANULADA';

            return {
              key: String(venta.id),
              cells: [
                <div key="fecha" className={`flex flex-col ${ventaAnulada ? 'text-red-600 line-through' : ''}`}>
                  <span className="text-xs">{fechaStr}</span>
                  <span className="text-[10px] text-muted">{horaStr}</span>
                </div>,
                <div key="fact" className="flex flex-col gap-0.5">
                  <strong className={`text-xs ${ventaAnulada ? 'text-red-600 line-through' : ''}`}>
                    {venta.numeroFactura || '-'}
                  </strong>
                  {ventaAnulada && (
                    <span className="badge badge-danger text-[10px] px-1 py-0">ANULADA</span>
                  )}
                </div>,
                <span key="cliente" className={`text-xs truncate ${ventaAnulada ? 'text-red-600 line-through' : ''}`}>
                  {cliente}
                </span>,
                <span key="productos" className={`text-xs ${ventaAnulada ? 'text-red-600 line-through' : ''}`}>
                  {String(productos)}
                </span>,
                <strong 
                  key="total" 
                  className={`text-xs whitespace-nowrap ${ventaAnulada ? 'text-red-600 line-through' : ''}`}
                >
                  {formatCurrency(total)}
                </strong>,
                <span 
                  key="metodo" 
                  className={`badge text-xs ${ventaAnulada ? 'badge-danger' : 'badge-info'}`}
                >
                  {venta.metodoPago || 'EFECTIVO'}
                </span>,
                <span key="estado">
                  {ventaAnulada ? (
                    <span className="badge badge-danger text-xs">❌</span>
                  ) : (
                    <span className="badge badge-success text-xs">✅</span>
                  )}
                </span>,
                <button
                  key="ver"
                  className={`btn btn-xs ${ventaAnulada ? 'btn-danger' : 'btn-primary'}`}
                  onClick={() => verDetalleFactura(venta.id)}
                  title={ventaAnulada ? 'Ver factura anulada' : 'Ver factura'}
                >
                  🧾
                </button>,
              ],
            };
          }),
        );

        setExportRows(
          ventas.map((venta: any) => {
            const fecha = new Date(venta.createdAt).toLocaleDateString('es-ES');
            const cliente = venta.cliente
              ? `${venta.cliente.nombre} ${venta.cliente.apellido || ''}`.trim()
              : 'Cliente General';
            const productos = venta.detalles ? venta.detalles.length : 0;
            const total = Number(venta.total || 0);
            const estado = venta.estado === 'ANULADA' ? 'ANULADA' : 'ACTIVA';
            return [
              fecha,
              venta.numeroFactura || '-',
              cliente,
              String(productos),
              total.toFixed(2),
              venta.metodoPago || 'EFECTIVO',
              estado, // Agregar columna de estado para Excel
            ];
          }),
        );
      }

      if (tipoReporte === 'productos' || tipoReporte === 'inventario') {
        const data =
          tipoReporte === 'productos'
            ? await reportesApi.ventasPorProducto(fechaInicio, fechaFin)
            : await reportesApi.productosMasVendidos(10, fechaInicio, fechaFin);

        setTituloGrafico('📊 Productos Más Vendidos');
        setTituloTabla('📋 Productos Más Vendidos');

        const top10 = (data || []).slice(0, 10);
        const labels = top10.map((d: any) => d.producto_nombre || d.nombre || 'Sin nombre');
        const valores = top10.map((d: any) => Number(d.totalVendido || d.totalCantidad || 0));

        setChartConfig({
          type: 'bar',
          data: {
            labels,
            datasets: [
              {
                label: 'Cantidad Vendida',
                data: valores,
                backgroundColor: 'rgba(37,99,235,0.8)',
                borderColor: '#2563eb',
                borderWidth: 1,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { display: true },
            },
            scales: {
              y: { beginAtZero: true },
            },
          },
        });

        setTableHeaders(['Producto', 'Código', 'Cantidad Vendida', 'Total Ventas', 'Acciones']);
        setTableRows(
          (data || []).map((prod: any) => {
            const nombre = prod.producto_nombre || prod.nombre || 'Sin nombre';
            const codigo = prod.producto_codigo || prod.codigo || '-';
            const cantidad = Number(prod.totalCantidad || prod.totalVendido || 0);
            const total = Number(prod.totalVentas || prod.totalIngresos || 0);
            const id = prod.producto_id || prod.id;

            return {
              key: String(id),
              cells: [
                <strong key="prod">{nombre}</strong>,
                codigo,
                cantidad.toFixed(0),
                <strong key="total">{formatCurrency(total)}</strong>,
                <button
                  key="ver"
                  className="btn btn-primary btn-sm"
                  onClick={() => showToast('Detalle del producto no disponible', 'info')}
                >
                  👁️
                </button>,
              ],
            };
          }),
        );

        setExportRows(
          (data || []).map((prod: any) => {
            const nombre = prod.producto_nombre || prod.nombre || 'Sin nombre';
            const codigo = prod.producto_codigo || prod.codigo || '-';
            const cantidad = Number(prod.totalCantidad || prod.totalVendido || 0);
            const total = Number(prod.totalVentas || prod.totalIngresos || 0);
            return [nombre, codigo, cantidad.toFixed(0), total.toFixed(2)];
          }),
        );
      }

      if (tipoReporte === 'clientes') {
        const data = await reportesApi.ventasPorCliente(fechaInicio, fechaFin);

        setTituloGrafico('📊 Ventas por Cliente');
        setTituloTabla('📋 Clientes');

        const totalClientes = (data || []).length;
        const totalGastado = (data || []).reduce(
          (acc: number, c: any) => acc + Number(c.totalGastado || 0),
          0,
        );
        const promedioTicket = totalClientes > 0 ? totalGastado / totalClientes : 0;

        setResumen({
          totalVentas: totalGastado,
          totalProductos: 0,
          totalClientes,
          promedioVenta: promedioTicket,
        });

        const top10 = (data || []).slice(0, 10);
        const labels = top10.map((d: any) =>
          `${d.cliente_nombre || ''} ${d.cliente_apellido || ''}`.trim() || 'Cliente',
        );
        const valores = top10.map((d: any) => Number(d.totalGastado || 0));

        setChartConfig({
          type: 'bar',
          data: {
            labels,
            datasets: [
              {
                label: 'Total Gastado (S/)',
                data: valores,
                backgroundColor: 'rgba(99,102,241,0.8)',
                borderColor: '#6366f1',
                borderWidth: 1,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { display: true },
              tooltip: {
                callbacks: {
                  label: (context: any) => `S/ ${context.parsed.y.toFixed(2)}`,
                },
              },
            },
            scales: {
              y: {
                beginAtZero: true,
                ticks: {
                  callback: (value: number) => `S/ ${value.toFixed(0)}`,
                },
              },
            },
          },
        });

        setTableHeaders([
          'Cliente',
          'Email',
          'Total Compras',
          'Total Gastado',
          'Ticket Promedio',
          'Acciones',
        ]);
        setTableRows(
          (data || []).map((cliente: any) => {
            const nombre =
              `${cliente.cliente_nombre || ''} ${cliente.cliente_apellido || ''}`.trim() ||
              'Cliente';
            const email = cliente.cliente_email || '-';
            const compras = Number(cliente.totalCompras || 0);
            const gastado = Number(cliente.totalGastado || 0);
            const promedio = Number(cliente.ticketPromedio || 0);
            const id = cliente.cliente_id || cliente.id;

            return {
              key: String(id),
              cells: [
                <strong key="cliente">{nombre}</strong>,
                email,
                compras.toString(),
                <strong key="gastado">{formatCurrency(gastado)}</strong>,
                formatCurrency(promedio),
                <button
                  key="ver"
                  className="btn btn-primary btn-sm"
                  onClick={async () => {
                    try {
                      const historial = await reportesApi.historialCliente(id);
                      window.alert(
                        `Historial del Cliente:\n\nTotal Compras: ${historial.totalCompras}\nTotal Gastado: S/ ${Number(historial.totalGastado).toFixed(2)}\nTicket Promedio: S/ ${Number(historial.ticketPromedio).toFixed(2)}`,
                      );
                    } catch (error) {
                      showToast('Error al cargar historial del cliente', 'error');
                    }
                  }}
                >
                  👁️
                </button>,
              ],
            };
          }),
        );

        setExportRows(
          (data || []).map((cliente: any) => {
            const nombre =
              `${cliente.cliente_nombre || ''} ${cliente.cliente_apellido || ''}`.trim() ||
              'Cliente';
            const email = cliente.cliente_email || '-';
            const compras = Number(cliente.totalCompras || 0);
            const gastado = Number(cliente.totalGastado || 0);
            const promedio = Number(cliente.ticketPromedio || 0);
            return [
              nombre,
              email,
              compras.toString(),
              gastado.toFixed(2),
              promedio.toFixed(2),
            ];
          }),
        );
      }

      if (tipoReporte === 'caja') {
        const data = await reportesApi.flujoCaja(fechaInicio, fechaFin);
        setTituloGrafico('📊 Flujo de Caja');
        setTituloTabla('📋 Movimientos por Método de Pago');

        const ingresos = data?.ingresos || {};
        const labels = Object.keys(ingresos);
        const valores = Object.values(ingresos).map((v: any) => Number(v));

        setChartConfig({
          type: 'doughnut',
          data: {
            labels,
            datasets: [
              {
                data: valores,
                backgroundColor: [
                  'rgba(16,185,129,0.8)',
                  'rgba(59,130,246,0.8)',
                  'rgba(139,92,246,0.8)',
                  'rgba(245,158,11,0.8)',
                ],
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { position: 'bottom' },
              tooltip: {
                callbacks: {
                  label: (context: any) => `${context.label}: S/ ${context.parsed.toFixed(2)}`,
                },
              },
            },
          },
        });

        const totalIngresos = Number(data?.totalIngresos || 0);

        setTableHeaders(['Método de Pago', 'Total Ingresos', 'Porcentaje']);
        setTableRows(
          Object.entries(ingresos).map(([metodo, monto]: [string, any]) => {
            const valor = Number(monto);
            const porcentaje = totalIngresos > 0 ? ((valor / totalIngresos) * 100).toFixed(1) : '0';
            return {
              key: metodo,
              cells: [
                <strong key="met">{metodo}</strong>,
                <strong key="total">{formatCurrency(valor)}</strong>,
                `${porcentaje}%`,
              ],
            };
          }),
        );

        setExportRows(
          Object.entries(ingresos).map(([metodo, monto]: [string, any]) => {
            const valor = Number(monto);
            const porcentaje = totalIngresos > 0 ? ((valor / totalIngresos) * 100).toFixed(1) : '0';
            return [metodo, valor.toFixed(2), `${porcentaje}%`];
          }),
        );
      }
    } catch (error: any) {
      console.error('Error al cargar reportes:', error);
      showToast(`Error al cargar reportes: ${error?.message ?? ''}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Cargar reportes cuando cambian las fechas o el tipo
  useEffect(() => {
    if (!fechaInicio || !fechaFin) return;
    cargarReportes();
  }, [tipoReporte, fechaInicio, fechaFin]);

  // Cargar reportes al montar el componente si las fechas están definidas
  useEffect(() => {
    if (fechaInicio && fechaFin) {
      cargarReportes();
    }
  }, []); // Solo al montar

  // Detectar cambios de día/mes y actualizar fechas automáticamente
  useEffect(() => {
    const verificarCambioDia = () => {
      const hoy = new Date();
      const diaHoy = hoy.getDate();
      
      // Si cambió el día o el mes, actualizar fechas y recargar
      if (diaHoy !== diaActual) {
        console.log('📅 Reportes - Cambio de día detectado, actualizando fechas...');
        setDiaActual(diaHoy);
        const nuevasFechas = obtenerFechasMesActual();
        setFechaInicio(nuevasFechas.inicio);
        setFechaFin(nuevasFechas.fin);
        // cargarReportes se ejecutará automáticamente por el useEffect que depende de fechaInicio/fechaFin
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
      console.log('🔄 Reportes - Venta realizada, recargando...');
      // Pequeño delay para asegurar que el backend haya guardado
      setTimeout(() => {
        cargarReportes();
      }, 500);
    };

    const handleVentaAnulada = () => {
      console.log('🔄 Reportes - Venta anulada, recargando...');
      // Pequeño delay para asegurar que el backend haya actualizado
      setTimeout(() => {
        cargarReportes();
      }, 500);
    };

    window.addEventListener('venta-realizada', handleVentaRealizada);
    window.addEventListener('venta-anulada', handleVentaAnulada);

    return () => {
      window.removeEventListener('venta-realizada', handleVentaRealizada);
      window.removeEventListener('venta-anulada', handleVentaAnulada);
    };
  }, [fechaInicio, fechaFin]); // Depender de fechas para que cargarReportes use las fechas correctas

  useEffect(() => {
    if (!chartConfig) {
      // Destruir gráfico anterior si existe
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
        chartInstanceRef.current = null;
      }
      return;
    }

    // Función para crear el gráfico cuando el canvas esté disponible
    const crearGrafico = () => {
      if (!chartRef.current) {
        console.warn('⚠️ Canvas aún no disponible, reintentando...');
        // Si el canvas aún no está disponible, intentar de nuevo después de un pequeño delay
        setTimeout(crearGrafico, 50);
        return;
      }
      
      console.log('📊 Creando gráfico con config:', chartConfig);
      
      // Destruir gráfico anterior si existe
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
        chartInstanceRef.current = null;
      }

      try {
        chartInstanceRef.current = new Chart(chartRef.current, chartConfig);
        console.log('✅ Gráfico creado exitosamente');
      } catch (error) {
        console.error('❌ Error al crear el gráfico:', error);
      }
    };

    // Usar un pequeño delay para asegurar que React haya renderizado el canvas
    const timer = setTimeout(crearGrafico, 100);

    return () => {
      clearTimeout(timer);
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
        chartInstanceRef.current = null;
      }
    };
  }, [chartConfig]);

  const topProductosView = useMemo(() => {
    if (topProductos.length === 0) {
      return <p className="py-8 text-center text-sm text-muted">No hay datos</p>;
    }

    return (
      <div className="space-y-3">
        {topProductos.map((prod, index) => (
          <div
            key={`${prod.nombre}-${index}`}
            className="flex items-center justify-between border-b border-border pb-3"
          >
            <div className="flex items-center gap-3">
              <span className="text-lg font-bold text-primary">#{index + 1}</span>
              <div>
                <p className="text-sm font-semibold text-ink">{prod.nombre}</p>
                <p className="text-xs text-muted">
                  {prod.cantidad.toFixed(0)} unidades • {formatCurrency(prod.total)}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }, [topProductos]);

  const exportarReporte = async () => {
    if (tableHeaders.length === 0 || exportRows.length === 0) {
      showToast('No hay datos para exportar', 'error');
      return;
    }

    try {
      showToast('Generando archivo Excel...', 'info');
      // Usar la API de exportación de reportes de ventas
      await exportacionApi.exportarReporteVentas(tipoReporte, fechaInicio, fechaFin);
      showToast('✅ Reporte exportado exitosamente a Excel', 'success');
    } catch (error: any) {
      console.error('Error al exportar reporte:', error);
      showToast(`❌ Error: ${error?.message ?? 'Error al exportar reporte'}`, 'error');
    }
  };

  return (
    <section className="space-y-6">
      <div className="card flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="section-title">📈 Reportes y Análisis</h2>
          <p className="text-sm text-muted">
            Análisis detallado de ventas, inventario y rendimiento
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button className="btn btn-secondary" onClick={exportarReporte}>
            📥 Exportar
          </button>
          <button 
            className="btn btn-primary" 
            onClick={cargarReportes}
            disabled={loading}
            title="Actualizar reporte con los datos más recientes (incluye ventas nuevas)"
          >
            {loading ? '⏳ Cargando...' : '🔄 Actualizar'}
          </button>
        </div>
      </div>

      <div className="card space-y-4">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-ink">📅 Fecha Inicio</label>
            <input
              type="date"
              className="input-field"
              value={fechaInicio}
              onChange={(event) => setFechaInicio(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-ink">📅 Fecha Fin</label>
            <input
              type="date"
              className="input-field"
              value={fechaFin}
              onChange={(event) => setFechaFin(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-ink">📊 Tipo de Reporte</label>
            <select
              className="select-field"
              value={tipoReporte}
              onChange={(event) => setTipoReporte(event.target.value)}
            >
              <option value="ventas">Ventas</option>
              <option value="productos">Productos Más Vendidos</option>
              <option value="clientes">Clientes</option>
              <option value="inventario">Inventario</option>
              <option value="caja">Caja</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="card border-l-4 border-success">
          <div className="flex items-start justify-between">
            <h3 className="text-sm font-semibold text-muted">Total Ventas</h3>
            <span className="text-2xl">💰</span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-primary">
            {formatCurrency(resumen.totalVentas)}
          </p>
        </div>
        <div className="card border-l-4 border-primary">
          <div className="flex items-start justify-between">
            <h3 className="text-sm font-semibold text-muted">Productos Vendidos</h3>
            <span className="text-2xl">📦</span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-primary">
            {resumen.totalProductos}
          </p>
        </div>
        <div className="card border-l-4 border-secondary">
          <div className="flex items-start justify-between">
            <h3 className="text-sm font-semibold text-muted">Clientes Atendidos</h3>
            <span className="text-2xl">👥</span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-primary">
            {resumen.totalClientes}
          </p>
        </div>
        <div className="card border-l-4 border-warning">
          <div className="flex items-start justify-between">
            <h3 className="text-sm font-semibold text-muted">Promedio por Venta</h3>
            <span className="text-2xl">📊</span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-primary">
            {formatCurrency(resumen.promedioVenta)}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="card space-y-4">
          <h3 className="text-lg font-semibold text-primary">{tituloGrafico}</h3>
          <div className="relative h-[400px]">
            {loading ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-sm text-muted">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-border border-t-primary" />
                Cargando gráfico...
              </div>
            ) : !chartConfig ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-sm text-muted">
                <span className="text-4xl">📊</span>
                <p className="text-center">
                  No hay datos disponibles para el período seleccionado
                </p>
                <p className="text-xs text-muted">
                  Intenta seleccionar un rango de fechas diferente o verifica que haya ventas registradas
                </p>
                <button
                  className="btn btn-primary btn-sm mt-2"
                  onClick={() => {
                    console.log('Estado actual:', {
                      chartConfig,
                      chartRef: chartRef.current,
                      chartInstance: chartInstanceRef.current,
                    });
                  }}
                >
                  🔍 Ver Debug Info
                </button>
              </div>
            ) : (
              <canvas 
                ref={chartRef}
                style={{ maxHeight: '100%', width: '100%' }}
              />
            )}
          </div>
        </div>

        <div className="card space-y-4">
          <h3 className="text-lg font-semibold text-primary">🏆 Top 5 Productos</h3>
          {topProductosView}
        </div>
      </div>

      <div className="card space-y-2 p-3 sm:p-4">
        <h3 className="text-sm sm:text-base font-semibold text-primary">{tituloTabla}</h3>
        <div className="overflow-x-auto -mx-2 sm:-mx-4 lg:mx-0">
          <div className="overflow-x-auto -mx-2 sm:-mx-4 lg:mx-0">
            <div className="inline-block min-w-full align-middle">
              <div className="overflow-hidden">
                <table className="w-full text-xs min-w-[800px]">
                  <thead className="bg-surface-2 text-left text-xs uppercase tracking-wide text-muted">
                    <tr>
                      {tableHeaders.map((header) => (
                        <th key={header} className="px-1.5 sm:px-2 py-1.5 sm:py-2">
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {loading ? (
                      <tr>
                        <td
                          colSpan={tableHeaders.length || 1}
                          className="px-1.5 sm:px-2 py-4 sm:py-6 text-center text-xs text-muted"
                        >
                          <div className="flex flex-col items-center gap-2">
                            <div className="h-5 w-5 sm:h-6 sm:w-6 animate-spin rounded-full border-4 border-border border-t-primary" />
                            <span>Cargando datos...</span>
                          </div>
                        </td>
                      </tr>
                    ) : tableRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={tableHeaders.length || 1}
                          className="px-1.5 sm:px-2 py-4 sm:py-6 text-center text-xs text-muted"
                        >
                          No hay datos disponibles
                        </td>
                      </tr>
                    ) : (
                      tableRows.map((row) => (
                        <tr key={row.key} className="hover:bg-surface">
                          {row.cells.map((cell, index) => (
                            <td key={`${row.key}-${index}`} className="px-1.5 sm:px-2 py-1.5 sm:py-2">
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ToastStack toasts={toasts} />
      {/* Modal de Detalle de Factura */}
      {modalFactura.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-card p-6 shadow-soft">
            <div className="flex items-center justify-between border-b border-border pb-4 mb-4">
              <h3 className="text-lg font-semibold text-primary">🧾 Detalle de Factura</h3>
              <button
                className="btn btn-outline btn-sm"
                onClick={() => setModalFactura({ open: false, venta: null, loading: false })}
              >
                ✕
              </button>
            </div>

            {modalFactura.loading ? (
              <div className="py-8 text-center text-muted">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-border border-t-primary mx-auto mb-4" />
                Cargando detalle de factura...
              </div>
            ) : modalFactura.venta ? (
              <div className="space-y-6">
                {/* Encabezado de Factura */}
                <div className="grid grid-cols-2 gap-4 border-b border-border pb-4">
                  <div>
                    <p className="text-sm text-muted">Número de Factura</p>
                    <p className="text-lg font-bold text-primary">{modalFactura.venta.numeroFactura}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-muted">Fecha</p>
                    <p className="text-lg font-semibold">
                      {new Date(modalFactura.venta.createdAt).toLocaleDateString('es-ES', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>

                {/* Cliente */}
                {modalFactura.venta.cliente && (
                  <div className="border-b border-border pb-4">
                    <p className="text-sm font-semibold text-ink mb-2">Cliente</p>
                    <div className="bg-surface p-3 rounded">
                      <p className="font-semibold">
                        {modalFactura.venta.cliente.nombre} {modalFactura.venta.cliente.apellido || ''}
                      </p>
                      {modalFactura.venta.cliente.telefono && (
                        <p className="text-sm text-muted">Tel: {modalFactura.venta.cliente.telefono}</p>
                      )}
                      {modalFactura.venta.cliente.email && (
                        <p className="text-sm text-muted">Email: {modalFactura.venta.cliente.email}</p>
                      )}
                      {modalFactura.venta.cliente.direccion && (
                        <p className="text-sm text-muted">Dirección: {modalFactura.venta.cliente.direccion}</p>
                      )}
                    </div>
                  </div>
                )}

                {/* Productos Vendidos */}
                <div>
                  <p className="text-sm font-semibold text-ink mb-3">Productos Vendidos</p>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-surface">
                        <tr>
                          <th className="px-4 py-2 text-left text-sm font-semibold">Producto</th>
                          <th className="px-4 py-2 text-center text-sm font-semibold">Cantidad</th>
                          <th className="px-4 py-2 text-right text-sm font-semibold">Precio Unit.</th>
                          <th className="px-4 py-2 text-right text-sm font-semibold">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {modalFactura.venta.detalles && modalFactura.venta.detalles.length > 0 ? (
                          modalFactura.venta.detalles.map((detalle, index) => (
                            <tr key={index} className="hover:bg-surface">
                              <td className="px-4 py-3">
                                <p className="font-semibold">{detalle.producto?.nombre || 'Producto eliminado'}</p>
                                {detalle.producto?.codigo && (
                                  <p className="text-xs text-muted">Código: {detalle.producto.codigo}</p>
                                )}
                              </td>
                              <td className="px-4 py-3 text-center">{detalle.cantidad}</td>
                              <td className="px-4 py-3 text-right">{formatCurrency(Number(detalle.precioUnitario))}</td>
                              <td className="px-4 py-3 text-right font-semibold">
                                {formatCurrency(Number(detalle.subtotal))}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={4} className="px-4 py-4 text-center text-muted">
                              No hay detalles disponibles
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Totales */}
                <div className="border-t border-border pt-4">
                  <div className="flex justify-end">
                    <div className="w-64 space-y-2">
                      <div className="flex justify-between">
                        <span className="text-muted">Subtotal:</span>
                        <span className="font-semibold">{formatCurrency(Number(modalFactura.venta.subtotal))}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted">IGV (18%):</span>
                        <span className="font-semibold">{formatCurrency(Number(modalFactura.venta.impuesto))}</span>
                      </div>
                      <div className="flex justify-between text-lg font-bold text-primary border-t border-border pt-2">
                        <span>Total:</span>
                        <span>{formatCurrency(Number(modalFactura.venta.total))}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Métodos de Pago */}
                {modalFactura.venta.pagos && modalFactura.venta.pagos.length > 0 && (
                  <div className="border-t border-border pt-4">
                    <p className="text-sm font-semibold text-ink mb-3">Métodos de Pago</p>
                    <div className="space-y-2">
                      {modalFactura.venta.pagos.map((pago, index) => (
                        <div key={index} className="flex justify-between items-center bg-surface p-3 rounded">
                          <span className="font-semibold">{pago.metodoPago}</span>
                          <span className="font-semibold text-primary">
                            {formatCurrency(Number(pago.monto))}
                          </span>
                          {pago.referencia && (
                            <span className="text-xs text-muted">Ref: {pago.referencia}</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Observaciones */}
                {modalFactura.venta.observaciones && (
                  <div className="border-t border-border pt-4">
                    <p className="text-sm font-semibold text-ink mb-2">Observaciones</p>
                    <p className="text-sm text-muted bg-surface p-3 rounded">{modalFactura.venta.observaciones}</p>
                  </div>
                )}

                {/* Botones de Acción */}
                <div className="flex justify-end gap-3 border-t border-border pt-4">
                  {(modalFactura.venta.estado === 'ACTIVA' || !modalFactura.venta.estado) && (
                    <button
                      className="btn btn-danger"
                      onClick={() => abrirModalAnular(modalFactura.venta!.id)}
                    >
                      ❌ Anular Venta
                    </button>
                  )}
                  {modalFactura.venta.estado === 'ANULADA' && (
                    <span className="badge badge-danger text-lg px-4 py-2">VENTA ANULADA</span>
                  )}
                  <button
                    className="btn btn-secondary"
                    onClick={() => imprimirFactura(modalFactura.venta!)}
                  >
                    🖨️ Imprimir
                  </button>
                  <button
                    className="btn btn-primary"
                    onClick={() => setModalFactura({ open: false, venta: null, loading: false })}
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-8 text-center text-danger">
                No se pudo cargar el detalle de la factura
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal de Confirmación de Anulación */}
      {modalAnular.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-card p-6 shadow-soft">
            <div className="flex items-center justify-between border-b border-border pb-4 mb-4">
              <h3 className="text-lg font-semibold text-danger">⚠️ Anular Venta</h3>
              <button
                className="btn btn-outline btn-sm"
                onClick={() => setModalAnular({ open: false, ventaId: null, motivo: '' })}
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div className="bg-warning/10 border border-warning/30 rounded-lg p-4">
                <p className="text-sm font-semibold text-warning mb-2">⚠️ Advertencia</p>
                <p className="text-sm text-ink">
                  Al anular esta venta:
                </p>
                <ul className="text-sm text-ink mt-2 list-disc list-inside space-y-1">
                  <li>Se revertirá el stock de todos los productos vendidos</li>
                  <li>Se registrará un movimiento de ENTRADA en el Kardex</li>
                  <li>La venta quedará marcada como ANULADA</li>
                  <li>Esta acción no se puede deshacer</li>
                </ul>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-ink">Motivo de Anulación (Opcional)</label>
                <textarea
                  className="input-field"
                  rows={3}
                  placeholder="Ej: Cliente canceló el pedido, producto defectuoso, etc."
                  value={modalAnular.motivo}
                  onChange={(e) => setModalAnular((prev) => ({ ...prev, motivo: e.target.value }))}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-border">
                <button
                  className="btn btn-secondary"
                  onClick={() => setModalAnular({ open: false, ventaId: null, motivo: '' })}
                >
                  Cancelar
                </button>
                <button
                  className="btn btn-danger"
                  onClick={confirmarAnular}
                >
                  ✅ Confirmar Anulación
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ToastStack toasts={toasts} />
    </section>
  );
}
