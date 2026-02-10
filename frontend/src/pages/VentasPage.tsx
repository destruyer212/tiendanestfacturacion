import { useEffect, useMemo, useRef, useState } from 'react';
import { productosApi, Producto } from '../api/productos';
import { ventasApi } from '../api/ventas';
import { exportacionApi } from '../api/exportacion';
import { configuracionApi } from '../api/configuracion';

type CartItem = {
  productoId: number;
  nombre: string;
  precioUnitario: number;
  cantidad: number;
  stock: number;
};

type ToastType = 'success' | 'error' | 'info';

type Toast = {
  id: number;
  message: string;
  type: ToastType;
};

const formatCurrency = (value: number) => `S/ ${value.toFixed(2)}`;

export default function VentasPage() {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [loading, setLoading] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [carrito, setCarrito] = useState<CartItem[]>([]);
  const [pagos, setPagos] = useState<Array<{ metodoPago: string; monto: number; referencia: string }>>([]);
  const [processing, setProcessing] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [mostrarModalPago, setMostrarModalPago] = useState(false);
  const [pagosDraft, setPagosDraft] = useState<
    Array<{ metodoPago: string; monto: number; referencia: string }>
  >([]);
  const [taxRate, setTaxRate] = useState(0.18);

  const barcodeBuffer = useRef('');
  const lastTime = useRef(0);

  const showToast = (message: string, type: ToastType = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 2000);
  };

  const cargarProductos = async () => {
    setLoading(true);
    try {
      const data = await productosApi.getAll();
      setProductos(data);
    } catch (error) {
      console.error('Error al cargar productos:', error);
      showToast('❌ Error al cargar productos', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarProductos();
  }, []);

  useEffect(() => {
    const cargarImpuesto = async () => {
      try {
        const impuesto = await configuracionApi.impuestos.getPorDefecto();
        if (impuesto && Number.isFinite(Number(impuesto.porcentaje))) {
          setTaxRate(Number(impuesto.porcentaje) / 100);
        }
      } catch (error) {
        console.error('Error al cargar impuesto por defecto:', error);
      }
    };
    cargarImpuesto();
  }, []);

  const addToCart = (producto: Producto) => {
    const precio = Number(producto.precio);
    const stock = Number(producto.stock);
    if (!Number.isFinite(precio) || !Number.isFinite(stock)) {
      showToast('❌ Producto inválido', 'error');
      return;
    }

    setCarrito((prev) => {
      const existing = prev.find((item) => item.productoId === producto.id);
      if (existing) {
        if (existing.cantidad >= stock) {
          showToast('⚠️ Stock insuficiente', 'error');
          return prev;
        }
        return prev.map((item) =>
          item.productoId === producto.id
            ? { ...item, cantidad: item.cantidad + 1, stock }
            : item,
        );
      }

      if (stock < 1) {
        showToast('⚠️ Stock insuficiente', 'error');
        return prev;
      }

      return [
        ...prev,
        {
          productoId: producto.id,
          nombre: producto.nombre,
          precioUnitario: precio,
          cantidad: 1,
          stock,
        },
      ];
    });
  };

  const buscarYAgregarPorCodigo = async (codigo: string) => {
    try {
      const producto = await productosApi.buscarPorCodigo(codigo);
      setProductos((prev) =>
        prev.some((item) => item.id === producto.id) ? prev : [producto, ...prev],
      );
      addToCart(producto);
      showToast(`✓ ${producto.nombre} agregado`, 'success');
    } catch (error) {
      console.error('Producto no encontrado:', error);
      showToast(`✗ Producto no encontrado: ${codigo}`, 'error');
    }
  };

  useEffect(() => {
    const handleKeyPress = async (event: KeyboardEvent) => {
      const now = Date.now();

      if (now - lastTime.current > 100) {
        barcodeBuffer.current = '';
      }

      if (event.key === 'Enter') {
        if (barcodeBuffer.current.trim().length >= 8) {
          event.preventDefault();
          const code = barcodeBuffer.current.trim();
          barcodeBuffer.current = '';
          await buscarYAgregarPorCodigo(code);
        }
      } else {
        barcodeBuffer.current += event.key;
      }

      lastTime.current = now;
    };

    document.addEventListener('keypress', handleKeyPress);
    return () => {
      document.removeEventListener('keypress', handleKeyPress);
    };
  }, []);

  const productosFiltrados = useMemo(() => {
    const query = busqueda.trim().toLowerCase();
    return productos
      .filter((producto) => producto.activo && producto.stock > 0)
      .filter((producto) => {
        if (!query) return true;
        return (
          producto.nombre.toLowerCase().includes(query) ||
          (producto.codigo?.toLowerCase().includes(query) ?? false) ||
          (producto.codigoBarras?.toLowerCase().includes(query) ?? false)
        );
      });
  }, [productos, busqueda]);

  const totalBruto = carrito.reduce(
    (acc, item) => acc + item.precioUnitario * item.cantidad,
    0,
  );
  const subtotal = taxRate > 0 ? totalBruto / (1 + taxRate) : totalBruto;
  const impuesto = totalBruto - subtotal;
  const total = totalBruto;
  const totalPagado = pagos.reduce((acc, pago) => acc + pago.monto, 0);
  const pendiente = total - totalPagado;
  const totalDraft = pagosDraft.reduce((acc, pago) => acc + (pago.monto || 0), 0);
  const pendienteDraft = total - totalDraft;

  const eliminarDelCarrito = (index: number) => {
    const item = carrito[index];
    setCarrito((prev) => prev.filter((_, idx) => idx !== index));
    showToast(`🗑️ ${item.nombre} eliminado`, 'info');
  };

  const actualizarCantidad = (index: number, cambio: number) => {
    setCarrito((prev) => {
      const next = [...prev];
      const item = next[index];
      if (!item) return prev;

      const nuevaCantidad = item.cantidad + cambio;
      if (nuevaCantidad < 1) {
        showToast(`🗑️ ${item.nombre} eliminado`, 'info');
        return prev.filter((_, idx) => idx !== index);
      }

      if (nuevaCantidad > item.stock) {
        showToast('⚠️ Stock insuficiente', 'error');
        return prev;
      }

      next[index] = { ...item, cantidad: nuevaCantidad };
      return next;
    });
  };

  const limpiarCarrito = () => {
    if (carrito.length === 0) return;
    if (window.confirm('¿Está seguro de limpiar el carrito?')) {
      setCarrito([]);
      showToast('🗑️ Carrito limpiado', 'info');
    }
  };

  const round2 = (value: number) => Math.round(value * 100) / 100;


  const abrirModalPago = () => {
    if (total <= 0) return;
    if (pagos.length > 0) {
      const base = pagos.map((pago) => ({ ...pago }));
      const baseTotal = base.reduce((acc, pago) => acc + (pago.monto || 0), 0);
      if (Math.abs(baseTotal - total) > 0.01) {
        const lastIndex = base.length - 1;
        const sumaOtros = base.reduce(
          (acc, pago, idx) => (idx === lastIndex ? acc : acc + (pago.monto || 0)),
          0,
        );
        const restante = Math.max(0, round2(total - sumaOtros));
        base[lastIndex] = { ...base[lastIndex], monto: restante };
      }
      setPagosDraft(base);
    } else {
      setPagosDraft([{ metodoPago: 'EFECTIVO', monto: round2(total), referencia: '' }]);
    }
    setMostrarModalPago(true);
  };

  const agregarMetodoPago = () => {
    setPagosDraft((prev) => {
      const usados = new Set(prev.map((p) => p.metodoPago));
      const disponibles = ['EFECTIVO', 'YAPE', 'PLIN', 'TRANSFERENCIA', 'TARJETA'].filter(
        (metodo) => !usados.has(metodo),
      );

      if (disponibles.length === 0) {
        showToast('⚠️ Ya usaste todos los métodos disponibles', 'info');
        return prev;
      }

      return [...prev, { metodoPago: disponibles[0], monto: 0, referencia: '' }];
    });
  };

  const actualizarMetodoPago = (index: number, metodo: string) => {
    setPagosDraft((prev) => {
      if (prev.some((pago, idx) => idx !== index && pago.metodoPago === metodo)) {
        showToast('⚠️ Ese método ya está agregado', 'error');
        return prev;
      }

      return prev.map((pago, idx) =>
        idx === index ? { ...pago, metodoPago: metodo, referencia: '' } : pago,
      );
    });
  };

  const actualizarMontoPago = (index: number, monto: number) => {
    setPagosDraft((prev) => {
      const next = prev.map((pago, idx) =>
        idx === index ? { ...pago, monto: round2(Math.max(0, monto)) } : pago,
      );

      if (next.length >= 2) {
        let candidatoIndex = -1;
        if (next.length === 2) {
          candidatoIndex = index === 0 ? 1 : 0;
        } else {
          candidatoIndex = next.findIndex(
            (pago, idx) => idx !== index && (!pago.monto || pago.monto <= 0),
          );
        }

        if (candidatoIndex >= 0) {
          const sumaOtros = next.reduce(
            (acc, pago, idx) => (idx === candidatoIndex ? acc : acc + (pago.monto || 0)),
            0,
          );
          const restante = Math.max(0, round2(total - sumaOtros));
          next[candidatoIndex] = { ...next[candidatoIndex], monto: restante };
        }
      }

      return next;
    });
  };

  const eliminarMetodoPago = (index: number) => {
    setPagosDraft((prev) => {
      const next = prev.filter((_, idx) => idx !== index);
      if (next.length === 1) {
        next[0] = { ...next[0], monto: round2(total) };
      }
      return next;
    });
  };

  const confirmarPagos = () => {
    if (pagosDraft.length === 0) {
      showToast('⚠️ Debe agregar al menos un método de pago', 'error');
      return;
    }

    const totalDraft = pagosDraft.reduce((acc, pago) => acc + (pago.monto || 0), 0);
    const diferencia = Math.abs(totalDraft - total);

    if (pagosDraft.some((pago) => pago.monto <= 0)) {
      showToast('⚠️ Todos los montos deben ser mayores a 0', 'error');
      return;
    }

    if (totalDraft > total + 0.01) {
      showToast(`⚠️ El total de pagos excede el total (${formatCurrency(total)})`, 'error');
      return;
    }

    if (diferencia > 0.01) {
      showToast(
        `⚠️ La suma de pagos (${formatCurrency(totalDraft)}) no coincide con el total (${formatCurrency(total)})`,
        'error',
      );
      return;
    }

    setPagos(pagosDraft);
    setPagosDraft([]);
    setMostrarModalPago(false);
    showToast('✅ Pagos agregados', 'success');
  };

  const eliminarPago = (index: number) => {
    setPagos((prev) => prev.filter((_, idx) => idx !== index));
    showToast('🗑️ Pago eliminado', 'info');
  };

  const procesarVenta = async () => {
    if (carrito.length === 0) {
      showToast('⚠️ El carrito está vacío', 'error');
      return;
    }

    if (pagos.length === 0) {
      showToast('⚠️ Debe agregar al menos un método de pago', 'error');
      return;
    }

    const diferencia = Math.abs(totalPagado - total);
    if (diferencia > 0.01) {
      showToast(
        `⚠️ La suma de pagos (${formatCurrency(totalPagado)}) no coincide con el total (${formatCurrency(total)})`,
        'error',
      );
      return;
    }

    setProcessing(true);

    try {
      const detalles = carrito.map((item) => ({
        productoId: item.productoId,
        cantidad: item.cantidad,
        precioUnitario: item.precioUnitario,
      }));

      const venta = await ventasApi.create({
        detalles,
        pagos: pagos.map((p) => ({
          metodoPago: p.metodoPago,
          monto: p.monto,
          referencia: p.referencia || null,
        })),
      });

      const resumenPagos = venta.pagos
        ? venta.pagos.map((p) => `${p.metodoPago}: ${formatCurrency(Number(p.monto))}`).join('\n')
        : '';

      showToast(
        `✅ Venta procesada: ${venta.numeroFactura} - Total: ${formatCurrency(Number(venta.total))}`,
        'success',
      );

      setCarrito([]);
      setPagos([]);
      cargarProductos();

      // Notificar a otras páginas (Dashboard, Caja, Reportes) que se hizo una venta
      window.dispatchEvent(new CustomEvent('venta-realizada', { detail: { ventaId: venta.id } }));
    } catch (error: any) {
      console.error('Error al procesar venta:', error);
      showToast(`❌ Error al procesar venta: ${error?.message || 'Error desconocido'}`, 'error');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <section className="space-y-6">
      <div className="card flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="section-title">💰 Punto de Venta</h2>
          <p className="text-sm text-muted">Escanea productos o búscalos manualmente.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            className="btn btn-secondary"
            onClick={async () => {
              try {
                showToast('Generando archivo Excel...', 'info');
                await exportacionApi.exportarVentas();
                showToast('✅ Ventas exportadas exitosamente a Excel', 'success');
              } catch (error: any) {
                console.error('Error al exportar ventas:', error);
                showToast(`❌ Error: ${error?.message ?? 'Error al exportar ventas'}`, 'error');
              }
            }}
          >
            📥 Exportar Excel
          </button>
          <button className="btn btn-secondary" onClick={limpiarCarrito}>
            🗑️ Limpiar
          </button>
          <button className="btn btn-primary" onClick={cargarProductos}>
            🔄 Actualizar
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="card space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-primary">🛍️ Productos Disponibles</h3>
            <span className="text-xs text-muted">{productosFiltrados.length} items</span>
          </div>

          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg text-muted">
              🔍
            </span>
            <input
              className="input-field pl-12"
              placeholder="Buscar por código de barras, código o nombre..."
              value={busqueda}
              onChange={(event) => setBusqueda(event.target.value)}
            />
          </div>

          <div className="max-h-[500px] space-y-3 overflow-y-auto pr-1">
            {loading ? (
              <div className="flex flex-col items-center gap-3 py-10 text-sm text-muted">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-border border-t-primary" />
                Cargando productos...
              </div>
            ) : productosFiltrados.length === 0 ? (
              <p className="text-center text-sm text-muted">No hay productos disponibles</p>
            ) : (
              productosFiltrados.map((producto) => {
                const precio = Number(producto.precio);
                const stock = Number(producto.stock);
                return (
                  <div
                    key={producto.id}
                    className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-card p-4 transition hover:border-primary hover:shadow-soft"
                  >
                    <div className="flex-1">
                      <p className="text-base font-semibold text-ink">{producto.nombre}</p>
                      <div className="mt-2 flex flex-wrap gap-4 text-xs text-muted">
                        <span>
                          📦 Stock:{' '}
                          <strong className={stock < 10 ? 'text-warning' : 'text-success'}>
                            {stock}
                          </strong>
                        </span>
                        <span>
                          💰 Precio:{' '}
                          <strong className="text-primary">{formatCurrency(precio)}</strong>
                        </span>
                      </div>
                      {producto.codigoBarras ? (
                        <p className="mt-2 text-xs text-muted">📊 {producto.codigoBarras}</p>
                      ) : null}
                    </div>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => addToCart(producto)}
                      title="Agregar al carrito"
                    >
                      ➕
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="card space-y-5 lg:sticky lg:top-24">
          <h3 className="text-lg font-semibold text-primary">🛒 Carrito de Venta</h3>

          <div className="max-h-[400px] min-h-[300px] space-y-3 overflow-y-auto">
            {carrito.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-10 text-center text-sm text-muted">
                <div className="text-4xl">🛒</div>
                <p>Agregue productos al carrito</p>
                <small>Use la pistola de código de barras o busque manualmente</small>
              </div>
            ) : (
              carrito.map((item, index) => {
                const itemTotal = item.precioUnitario * item.cantidad;
                return (
                  <div
                    key={`${item.productoId}-${index}`}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 transition hover:border-primary"
                  >
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-ink">{item.nombre}</p>
                      <p className="mt-1 text-xs text-muted">
                        {formatCurrency(item.precioUnitario)} × {item.cantidad} ={' '}
                        <span className="font-semibold text-primary">{formatCurrency(itemTotal)}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => actualizarCantidad(index, -1)}
                        title="Disminuir"
                      >
                        ➖
                      </button>
                      <span className="min-w-[24px] text-center text-sm font-bold text-ink">
                        {item.cantidad}
                      </span>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => actualizarCantidad(index, 1)}
                        title="Aumentar"
                      >
                        ➕
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => eliminarDelCarrito(index)}
                        title="Eliminar"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="panel space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3 text-sm">
              <span className="font-semibold">Subtotal:</span>
              <span className="font-semibold text-ink">{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex items-center justify-between border-b border-border pb-3 text-sm">
              <span className="font-semibold">IGV ({(taxRate * 100).toFixed(2)}%):</span>
              <span className="font-semibold text-ink">{formatCurrency(impuesto)}</span>
            </div>
            <div className="flex items-center justify-between border-t-2 border-primary pt-4 text-lg font-extrabold text-primary">
              <span>TOTAL:</span>
              <span>{formatCurrency(total)}</span>
            </div>

            <div className="space-y-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">Pagos:</span>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={abrirModalPago}
                  >
                    ➕ Agregar Pago
                  </button>
                </div>
                {pagos.length === 0 ? (
                  <p className="text-xs text-muted text-center py-2">No hay pagos agregados</p>
                ) : (
                  <div className="space-y-1 max-h-32 overflow-y-auto">
                    {pagos.map((pago, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between rounded-lg border border-border bg-surface p-2 text-xs"
                      >
                        <div className="flex-1">
                          <div className="font-semibold">{pago.metodoPago}</div>
                          {pago.referencia && (
                            <div className="text-muted text-xs">Ref: {pago.referencia}</div>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">{formatCurrency(pago.monto)}</span>
                          <button
                            className="btn btn-danger btn-xs"
                            onClick={() => eliminarPago(index)}
                            title="Eliminar pago"
                          >
                            🗑️
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {pagos.length > 0 && (
                  <div className="border-t border-border pt-2 space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span>Total Pagado:</span>
                      <span className="font-semibold">{formatCurrency(totalPagado)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Pendiente:</span>
                      <span className={`font-semibold ${pendiente > 0.01 ? 'text-warning' : 'text-success'}`}>
                        {formatCurrency(pendiente)}
                      </span>
                    </div>
                  </div>
                )}
              </div>
              <button
                className="btn btn-success btn-lg w-full"
                onClick={procesarVenta}
                disabled={processing || pagos.length === 0 || pendiente > 0.01}
              >
                {processing ? 'Procesando...' : pendiente > 0.01 ? `Falta ${formatCurrency(pendiente)}` : '💳 Procesar Venta'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Agregar Pago */}
      {mostrarModalPago && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-card p-6 shadow-soft">
            <h3 className="text-lg font-semibold text-primary mb-4">➕ Agregar Pago</h3>
            <div className="space-y-4">
              {pagosDraft.map((pago, index) => (
                <div key={`pago-draft-${index}`} className="space-y-3 rounded-xl border border-border bg-surface p-3">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-sm font-semibold text-ink">Método de Pago *</label>
                    {pagosDraft.length > 1 && (
                      <button
                        className="btn btn-danger btn-xs"
                        onClick={() => eliminarMetodoPago(index)}
                        title="Quitar método"
                      >
                        🗑️
                      </button>
                    )}
                  </div>
                  <select
                    className="select-field"
                    value={pago.metodoPago}
                    onChange={(e) => actualizarMetodoPago(index, e.target.value)}
                  >
                    <option value="EFECTIVO">💵 Efectivo</option>
                    <option value="YAPE">📱 Yape</option>
                    <option value="PLIN">📱 Plin</option>
                    <option value="TRANSFERENCIA">🏦 Transferencia</option>
                    <option value="TARJETA">💳 Tarjeta</option>
                  </select>
                  <div>
                    <label className="text-sm font-semibold text-ink">Monto *</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      max={total}
                      className="input-field"
                      value={pago.monto || ''}
                      onChange={(e) => actualizarMontoPago(index, Number(e.target.value) || 0)}
                      placeholder={`Máximo: ${formatCurrency(total)}`}
                    />
                  </div>
                </div>
              ))}
              <div className="flex items-center justify-between text-xs text-muted">
                <span>Pendiente: {formatCurrency(pendienteDraft)}</span>
                <button className="btn btn-secondary btn-sm" onClick={agregarMetodoPago}>
                  ➕ Agregar método
                </button>
              </div>
              <div className="flex justify-end gap-3">
                <button
                  className="btn btn-secondary"
                  onClick={() => {
                    setMostrarModalPago(false);
                    setPagosDraft([]);
                  }}
                >
                  Cancelar
                </button>
                <button className="btn btn-primary" onClick={confirmarPagos}>
                  Agregar pagos
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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
