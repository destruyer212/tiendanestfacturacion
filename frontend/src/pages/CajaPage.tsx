import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ToastStack from '../components/ToastStack';
import { useToasts } from '../hooks/useToasts';
import { getToken } from '../auth/storage';
import {
  cajaApi,
  CajaApertura,
  CajaMovimiento,
  ArqueoCaja,
  TipoMovimientoCaja,
} from '../api/caja';
import { ventasApi, type VentaResponse } from '../api/ventas';

export default function CajaPage() {
  const navigate = useNavigate();
  const { toasts, showToast } = useToasts();
  const [loading, setLoading] = useState(true);
  const [cajaAbierta, setCajaAbierta] = useState<CajaApertura | null>(null);
  const [movimientos, setMovimientos] = useState<CajaMovimiento[]>([]);
  const [arqueo, setArqueo] = useState<ArqueoCaja | null>(null);

  // Modales
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'abrir' | 'cerrar' | 'ingreso' | 'egreso' | 'arqueo'>('abrir');
  const [montoInput, setMontoInput] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [metodoPago, setMetodoPago] = useState('EFECTIVO');
  const [concepto, setConcepto] = useState('');
  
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

  const verFacturaDesdeMovimiento = async (ventaId: number) => {
    setModalFactura({ open: true, venta: null, loading: true });
    try {
      const venta = await ventasApi.getById(ventaId);
      setModalFactura({ open: true, venta, loading: false });
    } catch (error: any) {
      showToast(`Error al cargar factura: ${error?.message || 'Error desconocido'}`, 'error');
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
        
        // Recargar estado de caja para reflejar los cambios
        // Delay para dar tiempo al backend de actualizar
        setTimeout(async () => {
          await cargarEstado();
        }, 300);
        
        // Notificar a otras páginas (Dashboard, Reportes) que se anuló una venta
        window.dispatchEvent(new CustomEvent('venta-anulada', { detail: { ventaId: modalAnular.ventaId } }));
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
        <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">${formatoMoneda(Number(detalle.precioUnitario))}</td>
        <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right; font-weight: bold;">${formatoMoneda(Number(detalle.subtotal))}</td>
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
        <span style="font-weight: bold; color: #2563eb;">${formatoMoneda(Number(pago.monto))}</span>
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
      <span>${formatoMoneda(Number(venta.subtotal))}</span>
    </div>
    <div class="total-row">
      <span>IGV (18%):</span>
      <span>${formatoMoneda(Number(venta.impuesto))}</span>
    </div>
    <div class="total-row total-final">
      <span>TOTAL:</span>
      <span>${formatoMoneda(Number(venta.total))}</span>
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
        }, 250);
      };
    }
  };

  const imprimirReporteCaja = () => {
    if (!cajaAbierta) {
      showToast('No hay caja abierta para imprimir', 'error');
      return;
    }

    const fechaApertura = new Date(cajaAbierta.fechaApertura).toLocaleDateString('es-PE', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    const fechaActual = new Date().toLocaleDateString('es-PE', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    // Generar tabla de movimientos
    const movimientosHTML = movimientos.length > 0
      ? movimientos
          .map((mov) => {
            const fecha = new Date(mov.fecha).toLocaleString('es-PE', {
              year: 'numeric',
              month: '2-digit',
              day: '2-digit',
              hour: '2-digit',
              minute: '2-digit',
            });
            const tipo = mov.tipo === 'INGRESO' ? '📥 Ingreso' : '📤 Egreso';
            const monto = mov.tipo === 'INGRESO' 
              ? `<span style="color: #10b981; font-weight: bold;">+${formatoMoneda(Number(mov.monto))}</span>`
              : `<span style="color: #ef4444; font-weight: bold;">-${formatoMoneda(Number(mov.monto))}</span>`;
            const concepto = mov.referencia || (mov.venta ? `Venta #${mov.venta.numeroFactura}` : 'Sin concepto');
            const metodo = mov.metodoPago || 'N/A';
            const estado = mov.venta?.estado === 'ANULADA' ? '<span style="color: #ef4444; text-decoration: line-through;">ANULADA</span>' : '';
            
            return `
      <tr>
        <td style="padding: 8px; border-bottom: 1px solid #ddd;">${fecha}</td>
        <td style="padding: 8px; border-bottom: 1px solid #ddd;">${tipo} ${estado}</td>
        <td style="padding: 8px; border-bottom: 1px solid #ddd;">${concepto}</td>
        <td style="padding: 8px; border-bottom: 1px solid #ddd;">${metodo}</td>
        <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">${monto}</td>
      </tr>
    `;
          })
          .join('')
      : '<tr><td colspan="5" style="padding: 8px; text-align: center;">No hay movimientos registrados</td></tr>';

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Reporte de Caja - ${fechaActual}</title>
  <style>
    @media print {
      body { margin: 0; padding: 20px; }
      .no-print { display: none; }
      @page { margin: 1cm; }
    }
    body {
      font-family: Arial, sans-serif;
      max-width: 900px;
      margin: 0 auto;
      padding: 20px;
      color: #333;
    }
    .header {
      border-bottom: 3px solid #2563eb;
      padding-bottom: 20px;
      margin-bottom: 30px;
    }
    .header h1 {
      color: #2563eb;
      margin: 0;
      font-size: 28px;
    }
    .info-box {
      background: #f5f5f5;
      padding: 15px;
      border-radius: 8px;
      margin-bottom: 20px;
    }
    .info-row {
      display: flex;
      justify-content: space-between;
      margin-bottom: 8px;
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
    .resumen-box {
      background: #f0f9ff;
      border: 2px solid #2563eb;
      padding: 20px;
      border-radius: 8px;
      margin-top: 20px;
    }
    .resumen-row {
      display: flex;
      justify-content: space-between;
      padding: 8px 0;
      border-bottom: 1px solid #e0e0e0;
    }
    .resumen-total {
      font-size: 20px;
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
    <h1>💰 REPORTE DE CAJA</h1>
    <div class="info-box">
      <div class="info-row">
        <strong>Fecha de Apertura:</strong>
        <span>${fechaApertura}</span>
      </div>
      <div class="info-row">
        <strong>Fecha del Reporte:</strong>
        <span>${fechaActual}</span>
      </div>
      <div class="info-row">
        <strong>Monto Inicial:</strong>
        <span style="font-weight: bold; color: #2563eb;">${formatoMoneda(Number(cajaAbierta.montoInicial))}</span>
      </div>
    </div>
  </div>

  <div class="resumen-box">
    <h2 style="margin-top: 0; color: #2563eb;">📊 Resumen del Día</h2>
    <div class="resumen-row">
      <span>Ventas en Efectivo:</span>
      <strong>${formatoMoneda(resumen.ventasEfectivo)}</strong>
    </div>
    <div class="resumen-row">
      <span>Ventas con Tarjeta:</span>
      <strong>${formatoMoneda(resumen.ventasTarjeta)}</strong>
    </div>
    <div class="resumen-row">
      <span>Ventas Transferencia:</span>
      <strong>${formatoMoneda(resumen.ventasTransferencia)}</strong>
    </div>
    <div class="resumen-row">
      <span>Total Ingresos:</span>
      <strong>${formatoMoneda(resumen.totalIngresos)}</strong>
    </div>
    <div class="resumen-row">
      <span>Total Egresos:</span>
      <strong style="color: #ef4444;">${formatoMoneda(resumen.totalEgresos)}</strong>
    </div>
    <div class="resumen-row resumen-total">
      <span>TOTAL CAJA:</span>
      <span>${formatoMoneda(resumen.totalCaja)}</span>
    </div>
  </div>

  <h2 style="color: #2563eb; margin-top: 30px;">📋 Movimientos de Caja</h2>
  <table>
    <thead>
      <tr>
        <th>Fecha/Hora</th>
        <th>Tipo</th>
        <th>Concepto</th>
        <th>Método</th>
        <th style="text-align: right;">Monto</th>
      </tr>
    </thead>
    <tbody>
      ${movimientosHTML}
    </tbody>
  </table>

  ${arqueo ? `
  <div class="resumen-box" style="margin-top: 30px;">
    <h2 style="margin-top: 0; color: #2563eb;">📊 Arqueo de Caja</h2>
    <div class="resumen-row">
      <span>Saldo Esperado:</span>
      <strong>${formatoMoneda(Number(arqueo.resumen.saldoEsperado))}</strong>
    </div>
  </div>
  ` : ''}

  <div class="footer">
    <p>Reporte generado el ${fechaActual}</p>
    <p>Sistema POS - Tienda</p>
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
        }, 250);
      };
    }
  };

  const cargarEstado = async () => {
    try {
      // Verificar token antes de hacer la petición
      const token = getToken();
      if (!token) {
        navigate('/login', { replace: true });
        return;
      }

      const estado = await cajaApi.getEstado();
      setCajaAbierta(estado);
      if (estado) {
        // Cargar movimientos y arqueo en paralelo para mejor rendimiento
        await Promise.all([
          cargarMovimientos(estado.id),
          cargarArqueo(estado.id),
        ]);
      } else {
        setMovimientos([]);
        setArqueo(null);
      }
    } catch (error: any) {
      console.error('Error al cargar estado de caja:', error);
      
      // Si es error de autenticación, el cliente API ya maneja la redirección
      if (error?.message?.includes('Unauthorized') || error?.message?.includes('401')) {
        return; // No mostrar toast adicional, ya se redirige
      }
      
      showToast(`❌ Error: ${error?.message ?? 'Error al cargar estado de caja'}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const cargarMovimientos = async (cajaAperturaId?: number) => {
    try {
      const data = await cajaApi.getMovimientos(undefined, undefined, cajaAperturaId);
      setMovimientos(data);
    } catch (error: any) {
      console.error('Error al cargar movimientos:', error);
    }
  };

  const cargarArqueo = async (cajaAperturaId?: number) => {
    try {
      const data = await cajaApi.getArqueo(cajaAperturaId);
      setArqueo(data);
    } catch (error: any) {
      console.error('Error al cargar arqueo:', error);
    }
  };

  // Verificar autenticación antes de cargar datos
  useEffect(() => {
    const token = getToken();
    if (!token) {
      showToast('Sesión expirada. Por favor, inicia sesión nuevamente', 'error');
      navigate('/login', { replace: true });
      return;
    }
    cargarEstado();
  }, [navigate, showToast]);

  // Event listeners para actualización en tiempo real
  useEffect(() => {
    const handleVentaRealizada = () => {
      console.log('🔄 Caja - Venta realizada, recargando...');
      // Delay para dar tiempo al backend de procesar
      setTimeout(() => {
        cargarEstado();
      }, 500);
      // Segunda recarga después de un delay más largo para asegurar sincronización
      setTimeout(() => {
        console.log('🔄 Caja - Segunda recarga después de venta...');
        cargarEstado();
      }, 2000);
    };

    const handleVentaAnulada = () => {
      console.log('🔄 Caja - Venta anulada, recargando...');
      // Delay para dar tiempo al backend de procesar
      setTimeout(() => {
        cargarEstado();
      }, 500);
      // Segunda recarga después de un delay más largo para asegurar sincronización
      setTimeout(() => {
        console.log('🔄 Caja - Segunda recarga después de anulación...');
        cargarEstado();
      }, 2000);
    };

    window.addEventListener('venta-realizada', handleVentaRealizada);
    window.addEventListener('venta-anulada', handleVentaAnulada);

    return () => {
      window.removeEventListener('venta-realizada', handleVentaRealizada);
      window.removeEventListener('venta-anulada', handleVentaAnulada);
    };
  }, []);

  // Recargar cuando la página vuelve a estar visible
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden && cajaAbierta) {
        console.log('🔄 Página visible, recargando caja...');
        cargarEstado();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [cajaAbierta]);

  const resumen = useMemo(() => {
    if (arqueo) {
      return arqueo.resumen;
    }
    return {
      montoInicial: cajaAbierta ? Number(cajaAbierta.montoInicial) : 0,
      totalVentas: 0,
      totalIngresos: 0,
      totalEgresos: 0,
      saldoEsperado: cajaAbierta ? Number(cajaAbierta.montoInicial) : 0,
      ventasEfectivo: 0,
      ventasTarjeta: 0,
      ventasTransferencia: 0,
      totalCaja: cajaAbierta ? Number(cajaAbierta.montoInicial) : 0,
    };
  }, [arqueo, cajaAbierta]);

  const openModal = (mode: 'abrir' | 'cerrar' | 'ingreso' | 'egreso' | 'arqueo') => {
    setModalMode(mode);
    setMontoInput('');
    setObservaciones('');
    setConcepto('');
    setMetodoPago('EFECTIVO');
    setModalOpen(true);
  };

  const confirmarAbrir = async () => {
    const monto = Number(montoInput);
    if (!monto || monto < 0) {
      showToast('Ingrese un monto inicial válido', 'error');
      return;
    }
    try {
      const nuevaApertura = await cajaApi.abrirCaja(monto, observaciones || undefined);
      setCajaAbierta(nuevaApertura);
      setModalOpen(false);
      showToast('✅ Caja abierta correctamente', 'success');
      await cargarEstado();
    } catch (error: any) {
      console.error('Error al abrir caja:', error);
      showToast(`❌ Error: ${error?.message ?? 'Error al abrir caja'}`, 'error');
    }
  };

  const confirmarCerrar = async () => {
    const monto = Number(montoInput);
    if (!monto || monto < 0) {
      showToast('Ingrese un monto final válido', 'error');
      return;
    }
    try {
      await cajaApi.cerrarCaja(monto, observaciones || undefined);
      setCajaAbierta(null);
    setModalOpen(false);
      showToast('✅ Caja cerrada correctamente', 'success');
      await cargarEstado();
    } catch (error: any) {
      console.error('Error al cerrar caja:', error);
      showToast(`❌ Error: ${error?.message ?? 'Error al cerrar caja'}`, 'error');
    }
  };

  const confirmarMovimiento = async () => {
    const monto = Number(montoInput);
    if (!monto || monto <= 0) {
      showToast('Ingrese un monto válido mayor a 0', 'error');
      return;
    }
    if (!concepto.trim()) {
      showToast('Ingrese un concepto', 'error');
      return;
    }
    try {
      await cajaApi.registrarMovimiento({
        tipo: modalMode === 'ingreso' ? 'INGRESO' : 'EGRESO',
        metodoPago,
        monto,
        referencia: observaciones || undefined,
        concepto,
        origen: 'AJUSTE',
      });
    setModalOpen(false);
      showToast(`✅ ${modalMode === 'ingreso' ? 'Ingreso' : 'Egreso'} registrado correctamente`, 'success');
      await cargarEstado();
    } catch (error: any) {
      console.error('Error al registrar movimiento:', error);
      showToast(`❌ Error: ${error?.message ?? 'Error al registrar movimiento'}`, 'error');
    }
  };

  const formatoMoneda = (value: number) => `S/ ${value.toFixed(2)}`;
  const formatoFecha = (fecha: string) => {
    const date = new Date(fecha);
    const fechaStr = date.toLocaleDateString('es-PE', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const horaStr = date.toLocaleTimeString('es-PE', {
      hour: '2-digit',
      minute: '2-digit',
    });
    return { fecha: fechaStr, hora: horaStr };
  };

  return (
    <section className="space-y-6">
      <div className="card flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="section-title text-lg sm:text-xl">💵 Gestión de Caja</h2>
          <p className="text-xs sm:text-sm text-muted">
            Control de apertura, cierre y movimientos de caja
          </p>
        </div>
        <div className="flex flex-wrap gap-2 sm:gap-3">
          {!cajaAbierta ? (
            <button className="btn btn-success w-full sm:w-auto" onClick={() => openModal('abrir')}>
              💵 Abrir Caja
            </button>
          ) : (
            <button className="btn btn-danger w-full sm:w-auto" onClick={() => openModal('cerrar')}>
              🔒 Cerrar Caja
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="card p-10 text-center">
          <div className="flex flex-col items-center gap-3">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-border border-t-primary" />
            <p className="text-sm text-muted">Cargando información de caja...</p>
          </div>
        </div>
      ) : (
        <>
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <div className="card border-l-4 border-success p-3 sm:p-4">
          <div className="flex items-start justify-between">
            <h3 className="text-xs font-semibold text-muted">Monto Inicial</h3>
            <span className="text-lg sm:text-xl">💰</span>
          </div>
          <p className="mt-1.5 sm:mt-2 text-xl sm:text-2xl font-extrabold text-primary">
                {formatoMoneda(resumen.montoInicial)}
          </p>
        </div>
        <div className="card border-l-4 border-primary p-3 sm:p-4">
          <div className="flex items-start justify-between">
            <h3 className="text-xs font-semibold text-muted">Total Ventas</h3>
            <span className="text-lg sm:text-xl">💳</span>
          </div>
          <p className="mt-1.5 sm:mt-2 text-xl sm:text-2xl font-extrabold text-primary">
            {formatoMoneda(resumen.totalVentas)}
          </p>
        </div>
        <div className="card border-l-4 border-warning p-3 sm:p-4">
          <div className="flex items-start justify-between">
            <h3 className="text-xs font-semibold text-muted">Total Egresos</h3>
            <span className="text-lg sm:text-xl">💸</span>
          </div>
          <p className="mt-1.5 sm:mt-2 text-xl sm:text-2xl font-extrabold text-primary">
            {formatoMoneda(resumen.totalEgresos)}
          </p>
        </div>
        <div className="card border-l-4 border-secondary p-3 sm:p-4">
          <div className="flex items-start justify-between">
            <h3 className="text-xs font-semibold text-muted">Saldo Esperado</h3>
            <span className="text-lg sm:text-xl">💵</span>
          </div>
          <p className="mt-1.5 sm:mt-2 text-xl sm:text-2xl font-extrabold text-primary">
            {formatoMoneda(resumen.saldoEsperado)}
          </p>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.8fr_1fr]">
        <div className="card space-y-2 p-3 sm:p-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
            <h3 className="text-sm sm:text-base font-semibold text-primary">📋 Movimientos de Caja</h3>
                <div className="flex flex-wrap gap-1.5">
                  {cajaAbierta && (
                    <>
                      <button 
                        className="btn btn-secondary btn-xs" 
                        onClick={async () => {
                          setLoading(true);
                          await cargarEstado();
                          setLoading(false);
                        }}
                        disabled={loading}
                        title="Actualizar datos de caja"
                      >
                        {loading ? '⏳' : '🔄'} Actualizar
                      </button>
                      <button className="btn btn-primary btn-xs" onClick={() => openModal('ingreso')}>
              ➕ Registrar
            </button>
                    </>
                  )}
                </div>
          </div>
          <div className="overflow-x-auto -mx-2 sm:-mx-4 lg:mx-0">
            <div className="inline-block min-w-full align-middle">
              <div className="overflow-hidden">
                <table className="w-full text-xs min-w-[600px]">
                  <thead className="bg-surface-2 text-left text-xs uppercase tracking-wide text-muted">
                    <tr>
                      <th className="px-1.5 sm:px-2 py-1.5 sm:py-2">Fecha/Hora</th>
                      <th className="px-1.5 sm:px-2 py-1.5 sm:py-2">Tipo</th>
                      <th className="px-1.5 sm:px-2 py-1.5 sm:py-2">Concepto</th>
                      <th className="px-1.5 sm:px-2 py-1.5 sm:py-2 hidden sm:table-cell">Método</th>
                      <th className="px-1.5 sm:px-2 py-1.5 sm:py-2">Monto</th>
                      <th className="px-1.5 sm:px-2 py-1.5 sm:py-2 hidden lg:table-cell">Usuario</th>
                      <th className="px-1.5 sm:px-2 py-1.5 sm:py-2">Acciones</th>
                    </tr>
                  </thead>
              <tbody className="divide-y divide-border">
                    {loading ? (
                      <tr>
                        <td colSpan={7} className="px-1.5 sm:px-2 py-4 sm:py-6 text-center text-xs text-muted">
                          <div className="flex flex-col items-center gap-2">
                            <div className="h-5 w-5 sm:h-6 sm:w-6 animate-spin rounded-full border-4 border-border border-t-primary" />
                            <span>Cargando movimientos...</span>
                          </div>
                        </td>
                      </tr>
                    ) : movimientos.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-1.5 sm:px-2 py-4 sm:py-6 text-center text-xs text-muted">
                      No hay movimientos registrados
                    </td>
                  </tr>
                    ) : (
                      movimientos.map((mov) => {
                        const ventaAnulada = mov.venta?.estado === 'ANULADA';
                        const fechaHora = formatoFecha(mov.fecha);
                        return (
                          <tr
                            key={mov.id}
                            className={`hover:bg-surface ${ventaAnulada ? 'bg-red-50/50 border-l-4 border-red-500' : ''}`}
                          >
                            <td className="px-1.5 sm:px-2 py-1.5 sm:py-2 text-xs">
                              <div className="flex flex-col">
                                <span>{fechaHora.fecha}</span>
                                <span className="text-muted text-[10px]">{fechaHora.hora}</span>
                              </div>
                            </td>
                            <td className="px-1.5 sm:px-2 py-1.5 sm:py-2">
                              {mov.tipo === 'INGRESO' ? (
                                <span className={`badge text-xs ${ventaAnulada ? 'badge-danger' : 'badge-success'}`}>
                                  {ventaAnulada ? '❌' : '📥'}
                                </span>
                              ) : (
                                <span className="badge badge-danger text-xs">📤</span>
                              )}
                            </td>
                            <td className="px-1.5 sm:px-2 py-1.5 sm:py-2">
                              <div className="flex flex-col gap-0.5">
                                {mov.ventaId ? (
                                  <>
                                    <span className={`text-xs ${ventaAnulada ? 'text-red-600 line-through' : ''}`}>
                                      Venta #{mov.ventaId}
                                    </span>
                                    {ventaAnulada && (
                                      <span className="badge badge-danger text-[10px] px-1 py-0">ANULADA</span>
                                    )}
                                  </>
                                ) : (
                                  <span className="text-xs">{mov.referencia || 'Ajuste'}</span>
                                )}
                                <span className="text-[10px] text-muted sm:hidden">{mov.metodoPago}</span>
                              </div>
                            </td>
                            <td className="px-1.5 sm:px-2 py-1.5 sm:py-2 hidden sm:table-cell text-xs">{mov.metodoPago}</td>
                            <td className={`px-1.5 sm:px-2 py-1.5 sm:py-2 font-semibold text-xs whitespace-nowrap ${ventaAnulada ? 'text-red-600 line-through' : mov.tipo === 'INGRESO' ? 'text-success' : 'text-danger'}`}>
                              {mov.tipo === 'INGRESO' ? '+' : '-'} {formatoMoneda(Number(mov.monto))}
                            </td>
                            <td className="px-1.5 sm:px-2 py-1.5 sm:py-2 text-[10px] sm:text-xs text-muted hidden lg:table-cell">{mov.usuarioNombre || 'Sistema'}</td>
                            <td className="px-1.5 sm:px-2 py-1.5 sm:py-2">
                              {mov.ventaId && (
                                <button
                                  className={`btn btn-xs ${ventaAnulada ? 'btn-danger' : 'btn-primary'}`}
                                  onClick={() => verFacturaDesdeMovimiento(mov.ventaId!)}
                                  title={ventaAnulada ? 'Ver factura anulada' : 'Ver factura'}
                                >
                                  🧾
                                </button>
                              )}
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

        <div className="card space-y-3 p-3 sm:p-4 xl:sticky xl:top-20">
          <h3 className="text-sm sm:text-base font-semibold text-primary">⚡ Acciones Rápidas</h3>
          <div className="grid grid-cols-2 xl:grid-cols-1 gap-1.5">
                <button
                  className="btn btn-primary w-full btn-xs sm:btn-sm"
                  onClick={() => openModal('ingreso')}
                  disabled={!cajaAbierta}
                >
              💰 Ingreso
            </button>
                <button
                  className="btn btn-warning w-full btn-xs sm:btn-sm"
                  onClick={() => openModal('egreso')}
                  disabled={!cajaAbierta}
                >
              💸 Egreso
            </button>
                <button
                  className="btn btn-secondary w-full btn-xs sm:btn-sm col-span-2 xl:col-span-1"
                  onClick={() => {
                    if (cajaAbierta) {
                      cargarArqueo(cajaAbierta.id).then(() => openModal('arqueo'));
                    }
                  }}
                  disabled={!cajaAbierta}
                >
              📊 Arqueo
            </button>
                <button
                  className="btn btn-outline w-full btn-xs sm:btn-sm col-span-2 xl:col-span-1"
                  onClick={() => {
                    if (cajaAbierta) {
                      // Asegurar que tenemos el arqueo cargado
                      if (!arqueo && cajaAbierta) {
                        showToast('Cargando datos del reporte...', 'info');
                        cargarArqueo(cajaAbierta.id).then(() => {
                          setTimeout(() => {
                            imprimirReporteCaja();
                          }, 500);
                        });
                      } else {
                        imprimirReporteCaja();
                      }
                    }
                  }}
                  disabled={!cajaAbierta}
                >
              🖨️ Imprimir
            </button>
          </div>

          <div className="border-t border-border pt-3">
            <h4 className="text-xs sm:text-sm font-semibold text-ink mb-2">📊 Resumen del Día</h4>
            <div className="space-y-1.5 text-xs text-ink">
              <div className="flex items-center justify-between py-0.5">
                <span className="truncate pr-2">Efectivo:</span>
                <strong className="whitespace-nowrap text-xs">{formatoMoneda(resumen.ventasEfectivo)}</strong>
              </div>
              <div className="flex items-center justify-between py-0.5">
                <span className="truncate pr-2">Tarjeta:</span>
                <strong className="whitespace-nowrap text-xs">{formatoMoneda(resumen.ventasTarjeta)}</strong>
              </div>
              <div className="flex items-center justify-between py-0.5">
                <span className="truncate pr-2">Transferencia:</span>
                <strong className="whitespace-nowrap text-xs">{formatoMoneda(resumen.ventasTransferencia)}</strong>
              </div>
              <div className="flex items-center justify-between border-t border-border pt-1.5 mt-1.5 font-semibold text-primary text-xs sm:text-sm">
                <span>Total:</span>
                <strong>{formatoMoneda(resumen.totalCaja)}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
        </>
      )}

      {/* Modal de Apertura/Cierre */}
      {modalOpen && (modalMode === 'abrir' || modalMode === 'cerrar') ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2 sm:p-4">
          <div className="w-full max-w-md rounded-2xl bg-card p-4 sm:p-6 shadow-soft">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <h3 className="text-lg font-semibold text-primary">
                {modalMode === 'abrir' ? '💵 Abrir Caja' : '🔒 Cerrar Caja'}
              </h3>
              <button className="btn btn-outline btn-sm" onClick={() => setModalOpen(false)}>
                ✕
              </button>
            </div>
            <div className="mt-6 space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-ink">
                  {modalMode === 'abrir' ? 'Monto Inicial (S/)' : 'Monto Final (S/)'} *
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  className="input-field"
                  value={montoInput}
                  onChange={(event) => setMontoInput(event.target.value)}
                  placeholder="0.00"
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-ink">Observaciones</label>
                <textarea
                  className="input-field min-h-[120px]"
                  value={observaciones}
                  onChange={(event) => setObservaciones(event.target.value)}
                  placeholder="Observaciones opcionales..."
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancelar
                </button>
                <button
                  className="btn btn-primary"
                  onClick={modalMode === 'abrir' ? confirmarAbrir : confirmarCerrar}
                >
                  Confirmar
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Modal de Ingreso/Egreso */}
      {modalOpen && (modalMode === 'ingreso' || modalMode === 'egreso') ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2 sm:p-4">
          <div className="w-full max-w-md rounded-2xl bg-card p-4 sm:p-6 shadow-soft">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <h3 className="text-lg font-semibold text-primary">
                {modalMode === 'ingreso' ? '💰 Registrar Ingreso' : '💸 Registrar Egreso'}
              </h3>
              <button className="btn btn-outline btn-sm" onClick={() => setModalOpen(false)}>
                ✕
              </button>
            </div>
            <div className="mt-6 space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-ink">Concepto *</label>
                <input
                  type="text"
                  className="input-field"
                  value={concepto}
                  onChange={(event) => setConcepto(event.target.value)}
                  placeholder="Ej: Venta adicional, Pago de servicios, etc."
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-ink">Monto (S/) *</label>
                <input
                  type="number"
                  min={0.01}
                  step="0.01"
                  className="input-field"
                  value={montoInput}
                  onChange={(event) => setMontoInput(event.target.value)}
                  placeholder="0.00"
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-ink">Método de Pago *</label>
                <select
                  className="select-field"
                  value={metodoPago}
                  onChange={(event) => setMetodoPago(event.target.value)}
                  required
                >
                  <option value="EFECTIVO">Efectivo</option>
                  <option value="TARJETA">Tarjeta</option>
                  <option value="TRANSFERENCIA">Transferencia</option>
                  <option value="YAPE">Yape</option>
                  <option value="PLIN">Plin</option>
                  <option value="OTRO">Otro</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-ink">Referencia/Notas</label>
                <textarea
                  className="input-field min-h-[100px]"
                  value={observaciones}
                  onChange={(event) => setObservaciones(event.target.value)}
                  placeholder="Referencia, número de operación, notas adicionales..."
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancelar
                </button>
                <button className="btn btn-primary" onClick={confirmarMovimiento}>
                  Registrar
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Modal de Arqueo */}
      {modalOpen && modalMode === 'arqueo' ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2 sm:p-4">
          <div className="w-full max-w-4xl rounded-2xl bg-card p-4 sm:p-6 shadow-soft max-h-[95vh] sm:max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-border pb-3 sm:pb-4 mb-4 sm:mb-6">
              <h3 className="text-base sm:text-lg font-semibold text-primary">📊 Arqueo de Caja</h3>
              <button className="btn btn-outline btn-sm" onClick={() => setModalOpen(false)}>
                ✕
              </button>
            </div>
            <div className="mt-4 sm:mt-6 space-y-4 sm:space-y-6">
              {!arqueo ? (
                <div className="flex flex-col items-center justify-center py-10">
                  <div className="h-10 w-10 animate-spin rounded-full border-4 border-border border-t-primary mb-4" />
                  <p className="text-sm text-muted">Cargando arqueo...</p>
                </div>
              ) : (
                <>
                  <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2">
                    <div className="card bg-surface p-3 sm:p-4">
                      <h4 className="text-xs sm:text-sm font-semibold text-muted mb-2">Monto Inicial</h4>
                      <p className="text-xl sm:text-2xl font-bold text-primary">{formatoMoneda(arqueo.resumen.montoInicial)}</p>
                    </div>
                    <div className="card bg-surface p-3 sm:p-4">
                      <h4 className="text-xs sm:text-sm font-semibold text-muted mb-2">Total Ingresos</h4>
                      <p className="text-xl sm:text-2xl font-bold text-success">{formatoMoneda(arqueo.resumen.totalIngresos)}</p>
                    </div>
                    <div className="card bg-surface p-3 sm:p-4">
                      <h4 className="text-xs sm:text-sm font-semibold text-muted mb-2">Total Egresos</h4>
                      <p className="text-xl sm:text-2xl font-bold text-danger">{formatoMoneda(arqueo.resumen.totalEgresos)}</p>
                    </div>
                    <div className="card bg-surface p-3 sm:p-4">
                      <h4 className="text-xs sm:text-sm font-semibold text-muted mb-2">Saldo Esperado</h4>
                      <p className="text-xl sm:text-2xl font-bold text-primary">{formatoMoneda(arqueo.resumen.saldoEsperado)}</p>
                    </div>
                  </div>

                  <div className="border-t border-border pt-3 sm:pt-4">
                    <h4 className="text-xs sm:text-sm font-semibold text-ink mb-3">Desglose de Ventas</h4>
                    <div className="grid gap-2 sm:gap-3 grid-cols-1 sm:grid-cols-3">
                      <div className="p-2 sm:p-3 bg-surface rounded-lg">
                        <p className="text-xs text-muted">Efectivo</p>
                        <p className="text-base sm:text-lg font-semibold text-primary">{formatoMoneda(arqueo.resumen.ventasEfectivo)}</p>
                      </div>
                      <div className="p-2 sm:p-3 bg-surface rounded-lg">
                        <p className="text-xs text-muted">Tarjeta</p>
                        <p className="text-base sm:text-lg font-semibold text-primary">{formatoMoneda(arqueo.resumen.ventasTarjeta)}</p>
                      </div>
                      <div className="p-2 sm:p-3 bg-surface rounded-lg">
                        <p className="text-xs text-muted">Transferencia</p>
                        <p className="text-base sm:text-lg font-semibold text-primary">{formatoMoneda(arqueo.resumen.ventasTransferencia)}</p>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-border pt-3 sm:pt-4">
                    <h4 className="text-xs sm:text-sm font-semibold text-ink mb-3">Movimientos ({arqueo.movimientos.length})</h4>
                    <div className="overflow-x-auto -mx-2 sm:mx-0 max-h-64 sm:max-h-96">
                      <div className="inline-block min-w-full align-middle">
                        <div className="overflow-hidden">
                          <table className="w-full text-xs sm:text-sm min-w-[500px]">
                            <thead className="bg-surface-2 text-left text-xs uppercase tracking-wide text-muted sticky top-0">
                              <tr>
                                <th className="px-2 sm:px-4 py-2">Fecha</th>
                                <th className="px-2 sm:px-4 py-2">Tipo</th>
                                <th className="px-2 sm:px-4 py-2">Método</th>
                                <th className="px-2 sm:px-4 py-2">Monto</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                              {arqueo.movimientos.length === 0 ? (
                                <tr>
                                  <td colSpan={4} className="px-2 sm:px-4 py-6 sm:py-8 text-center text-xs sm:text-sm text-muted">
                                    No hay movimientos registrados
                                  </td>
                                </tr>
                              ) : (
                            arqueo.movimientos.map((mov) => {
                              const ventaAnulada = mov.venta?.estado === 'ANULADA';
                              const fechaHora = formatoFecha(mov.fecha);
                              return (
                                <tr
                                  key={mov.id}
                                  className={`hover:bg-surface ${ventaAnulada ? 'bg-red-50/50 border-l-4 border-red-500' : ''}`}
                                >
                                  <td className="px-2 sm:px-4 py-2 text-xs">
                                    <div className="flex flex-col">
                                      <span>{fechaHora.fecha}</span>
                                      <span className="text-muted text-[10px]">{fechaHora.hora}</span>
                                    </div>
                                  </td>
                                      <td className="px-2 sm:px-4 py-2">
                                        {mov.tipo === 'INGRESO' ? (
                                          <span className={`badge text-xs ${ventaAnulada ? 'badge-danger' : 'badge-success'}`}>
                                            {ventaAnulada ? '❌ Anulado' : 'Ingreso'}
                                          </span>
                                        ) : (
                                          <span className="badge badge-danger text-xs">Egreso</span>
                                        )}
                                      </td>
                                      <td className="px-2 sm:px-4 py-2">
                                        <div className="flex items-center gap-1 sm:gap-2">
                                          <span className="text-xs sm:text-sm">{mov.metodoPago}</span>
                                          {ventaAnulada && (
                                            <span className="badge badge-danger text-xs">ANULADA</span>
                                          )}
                                        </div>
                                      </td>
                                    <td className={`px-2 sm:px-4 py-2 font-semibold text-xs sm:text-sm whitespace-nowrap ${ventaAnulada ? 'text-red-600 line-through' : mov.tipo === 'INGRESO' ? 'text-success' : 'text-danger'}`}>
                                      {mov.tipo === 'INGRESO' ? '+' : '-'} {formatoMoneda(Number(mov.monto))}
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
                </>
              )}

              <div className="flex flex-wrap gap-2">
                <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cerrar
                </button>
                {arqueo && (
                  <button
                    className="btn btn-primary"
                    onClick={() => {
                      window.print();
                    }}
                  >
                    🖨️ Imprimir
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}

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
                              <td className="px-4 py-3 text-right">{formatoMoneda(Number(detalle.precioUnitario))}</td>
                              <td className="px-4 py-3 text-right font-semibold">
                                {formatoMoneda(Number(detalle.subtotal))}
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
                        <span className="font-semibold">{formatoMoneda(Number(modalFactura.venta.subtotal))}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted">IGV (18%):</span>
                        <span className="font-semibold">{formatoMoneda(Number(modalFactura.venta.impuesto))}</span>
                      </div>
                      <div className="flex justify-between text-lg font-bold text-primary border-t border-border pt-2">
                        <span>Total:</span>
                        <span>{formatoMoneda(Number(modalFactura.venta.total))}</span>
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
                            {formatoMoneda(Number(pago.monto))}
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
