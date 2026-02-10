import { FormEvent, useEffect, useMemo, useState } from 'react';
import ToastStack from '../components/ToastStack';
import { useToasts } from '../hooks/useToasts';
import { comprasApi, type OrdenCompra, type Compra, type CreateOrdenCompraDto, type CreateCompraDto } from '../api/compras';
import { proveedoresApi, type Proveedor } from '../api/proveedores';
import { productosApi, type Producto } from '../api/productos';
import { exportacionApi } from '../api/exportacion';

type Vista = 'ordenes' | 'compras' | 'nueva-orden' | 'nueva-compra';

type ItemCarrito = {
  productoId: number;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  cantidadPaquetes?: number;
  unidadesPorPaquete?: number;
};

const formatCurrency = (value: number) => `S/ ${value.toFixed(2)}`;

export default function ComprasPage() {
  const { toasts, showToast } = useToasts();
  const [vista, setVista] = useState<Vista>('ordenes');
  const [loading, setLoading] = useState(false);
  
  // Datos
  const [ordenes, setOrdenes] = useState<OrdenCompra[]>([]);
  const [compras, setCompras] = useState<Compra[]>([]);
  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  
  // Formulario nueva orden
  const [ordenForm, setOrdenForm] = useState({
    proveedorId: 0,
    observaciones: '',
  });
  const [carritoOrden, setCarritoOrden] = useState<ItemCarrito[]>([]);
  const [busquedaProductos, setBusquedaProductos] = useState('');
  
  // Formulario nueva compra
  const [compraForm, setCompraForm] = useState({
    proveedorId: 0,
    ordenId: 0,
    numeroDocumento: '',
    tipoDocumento: 'FACTURA' as 'FACTURA' | 'BOLETA' | 'OTRO',
    fechaEmision: new Date().toISOString().split('T')[0],
    subtotal: 0,
    impuesto: 0,
    total: 0,
  });

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    setLoading(true);
    try {
      const [ordenesData, comprasData, proveedoresData, productosData] = await Promise.all([
        comprasApi.listarOrdenes(),
        comprasApi.listarCompras(),
        proveedoresApi.getAll(),
        productosApi.getAll(),
      ]);
      setOrdenes(ordenesData);
      setCompras(comprasData);
      setProveedores(proveedoresData);
      setProductos(productosData);
    } catch (error: any) {
      showToast(`Error al cargar datos: ${error?.message ?? ''}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const agregarProductoAlCarrito = (producto: Producto) => {
    // Si el producto ya tiene un precio de compra registrado, usarlo.
    // Si no, estimar como 70% del precio de venta (comportamiento anterior).
    const precioCompraBase =
      producto.precioCompra != null
        ? Number(producto.precioCompra)
        : Number(producto.precio) * 0.7;
    const precioRedondeado = Number(precioCompraBase.toFixed(2));
    
    setCarritoOrden((prev) => {
      const existe = prev.find((item) => item.productoId === producto.id);
      if (existe) {
        return prev.map((item) => {
          if (item.productoId === producto.id) {
            const nuevaCantidad = item.cantidad + 1;
            return {
              ...item,
              cantidad: nuevaCantidad,
              subtotal: Number((nuevaCantidad * item.precioUnitario).toFixed(2)),
            };
          }
          return item;
        });
      }
      return [
        ...prev,
        {
          productoId: producto.id,
          nombre: producto.nombre,
          cantidad: 1,
          precioUnitario: precioRedondeado,
          subtotal: precioRedondeado,
          cantidadPaquetes: undefined,
          unidadesPorPaquete: undefined,
        },
      ];
    });
  };

  const actualizarCantidad = (productoId: number, cantidad: number) => {
    if (cantidad <= 0) {
      setCarritoOrden((prev) => prev.filter((item) => item.productoId !== productoId));
      return;
    }
    setCarritoOrden((prev) =>
      prev.map((item) =>
        item.productoId === productoId
          ? { ...item, cantidad, subtotal: cantidad * item.precioUnitario }
          : item,
      ),
    );
  };

  const totalesOrden = useMemo(() => {
    const subtotal = carritoOrden.reduce((sum, item) => sum + item.subtotal, 0);
    const impuesto = subtotal * 0.18;
    const total = subtotal + impuesto;
    return { subtotal, impuesto, total };
  }, [carritoOrden]);

  const validarItemCarrito = (item: ItemCarrito): string | null => {
    // Validar cantidad
    if (!item.cantidad || item.cantidad <= 0 || !Number.isInteger(item.cantidad)) {
      return `${item.nombre}: La cantidad debe ser un número entero mayor a 0`;
    }
    if (item.cantidad > 9999999) {
      return `${item.nombre}: La cantidad excede el límite permitido (9,999,999)`;
    }

    // Validar precio
    if (!item.precioUnitario || item.precioUnitario <= 0) {
      return `${item.nombre}: El precio unitario debe ser mayor a 0`;
    }

    // Validar consistencia de paquetes
    const tienePaquetes = item.cantidadPaquetes != null || item.unidadesPorPaquete != null;
    if (tienePaquetes) {
      if (!item.cantidadPaquetes || item.cantidadPaquetes <= 0 || !Number.isInteger(item.cantidadPaquetes)) {
        return `${item.nombre}: Si usa paquetes, la cantidad de paquetes debe ser un número entero mayor a 0`;
      }
      if (!item.unidadesPorPaquete || item.unidadesPorPaquete <= 0 || !Number.isInteger(item.unidadesPorPaquete)) {
        return `${item.nombre}: Si usa paquetes, las unidades por paquete deben ser un número entero mayor a 0`;
      }
      
      // Validar que el cálculo coincida
      const unidadesCalculadas = item.cantidadPaquetes * item.unidadesPorPaquete;
      if (Math.abs(unidadesCalculadas - item.cantidad) > 0.01) {
        return `${item.nombre}: Las unidades totales (${item.cantidad}) no coinciden con el cálculo de paquetes (${item.cantidadPaquetes} × ${item.unidadesPorPaquete} = ${unidadesCalculadas})`;
      }
    }

    // Validar subtotal
    const subtotalCalculado = item.cantidad * item.precioUnitario;
    if (Math.abs(subtotalCalculado - item.subtotal) > 0.01) {
      return `${item.nombre}: Error en el cálculo del subtotal`;
    }

    return null;
  };

  const crearOrden = async (event: FormEvent) => {
    event.preventDefault();
    if (!ordenForm.proveedorId) {
      showToast('Seleccione un proveedor', 'error');
      return;
    }
    if (carritoOrden.length === 0) {
      showToast('Agregue productos a la orden', 'error');
      return;
    }

    // Validar todos los items antes de enviar
    for (const item of carritoOrden) {
      const error = validarItemCarrito(item);
      if (error) {
        showToast(error, 'error');
        return;
      }
    }

    try {
      const dto: CreateOrdenCompraDto = {
        proveedorId: ordenForm.proveedorId,
        observaciones: ordenForm.observaciones || undefined,
        detalles: carritoOrden.map((item) => ({
          productoId: item.productoId,
          cantidad: item.cantidad,
          precioUnitario: Number(item.precioUnitario.toFixed(2)),
          cantidadPaquetes: item.cantidadPaquetes,
          unidadesPorPaquete: item.unidadesPorPaquete,
        })),
      };
      await comprasApi.crearOrden(dto);
      showToast('✅ Orden de compra creada', 'success');
      setVista('ordenes');
      setCarritoOrden([]);
      setOrdenForm({ proveedorId: 0, observaciones: '' });
      setBusquedaProductos('');
      await cargarDatos();
    } catch (error: any) {
      const mensaje = error?.response?.data?.message || error?.message || 'Error desconocido';
      showToast(`Error al crear orden: ${mensaje}`, 'error');
    }
  };

  const cambiarEstadoOrden = async (id: number, nuevoEstado: 'APROBADA' | 'RECIBIDA' | 'ANULADA') => {
    try {
      await comprasApi.actualizarEstadoOrden(id, { estado: nuevoEstado });
      showToast(`✅ Orden ${nuevoEstado.toLowerCase()}`, 'success');
      await cargarDatos();
    } catch (error: any) {
      showToast(`Error al cambiar estado: ${error?.message ?? ''}`, 'error');
    }
  };

  const registrarCompra = async (event: FormEvent) => {
    event.preventDefault();
    if (!compraForm.proveedorId || !compraForm.numeroDocumento) {
      showToast('Complete los campos obligatorios', 'error');
      return;
    }

    try {
      const dto: CreateCompraDto = {
        proveedorId: compraForm.proveedorId,
        ordenId: compraForm.ordenId || undefined,
        numeroDocumento: compraForm.numeroDocumento,
        tipoDocumento: compraForm.tipoDocumento,
        fechaEmision: new Date(compraForm.fechaEmision).toISOString(),
        subtotal: compraForm.subtotal,
        impuesto: compraForm.impuesto,
        total: compraForm.total,
      };
      await comprasApi.registrarCompra(dto);
      showToast('✅ Compra registrada', 'success');
      setVista('compras');
      setCompraForm({
        proveedorId: 0,
        ordenId: 0,
        numeroDocumento: '',
        tipoDocumento: 'FACTURA',
        fechaEmision: new Date().toISOString().split('T')[0],
        subtotal: 0,
        impuesto: 0,
        total: 0,
      });
      await cargarDatos();
    } catch (error: any) {
      showToast(`Error al registrar compra: ${error?.message ?? ''}`, 'error');
    }
  };

  const exportarCompras = async () => {
    try {
      showToast('Generando archivo Excel...', 'info');
      await exportacionApi.exportarCompras();
      showToast('✅ Compras exportadas exitosamente a Excel', 'success');
    } catch (error: any) {
      console.error('Error al exportar compras:', error);
      showToast(`❌ Error: ${error?.message ?? 'Error al exportar compras'}`, 'error');
    }
  };

  return (
    <section className="space-y-6">
      <div className="card flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="section-title">🛒 Gestión de Compras</h2>
          <p className="text-sm text-muted">Órdenes de compra y registro de facturas</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-secondary" onClick={exportarCompras}>
            📥 Exportar Excel
          </button>
          <button
            className={`btn ${vista === 'ordenes' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setVista('ordenes')}
          >
            📋 Órdenes
          </button>
          <button
            className={`btn ${vista === 'compras' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setVista('compras')}
          >
            🧾 Compras
          </button>
          <button className="btn btn-success" onClick={() => {
            setVista('nueva-orden');
            setBusquedaProductos('');
            setCarritoOrden([]);
            setOrdenForm({ proveedorId: 0, observaciones: '' });
          }}>
            ➕ Nueva Orden
          </button>
          <button className="btn btn-info" onClick={() => setVista('nueva-compra')}>
            ➕ Nueva Compra
          </button>
        </div>
      </div>

      {vista === 'ordenes' && (
        <div className="card">
          <h3 className="text-lg font-semibold text-ink mb-4">📋 Órdenes de Compra</h3>
          {loading ? (
            <div className="py-8 text-center text-muted">Cargando...</div>
          ) : ordenes.length === 0 ? (
            <div className="py-8 text-center text-muted">No hay órdenes de compra</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-surface">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold">ID</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Proveedor</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Fecha</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Estado</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Total</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {ordenes.map((orden) => (
                    <tr key={orden.id} className="hover:bg-surface">
                      <td className="px-4 py-3 font-semibold">#{orden.id}</td>
                      <td className="px-4 py-3">{orden.proveedor?.nombre || 'N/A'}</td>
                      <td className="px-4 py-3">{new Date(orden.fecha).toLocaleDateString('es-ES')}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`badge ${
                            orden.estado === 'APROBADA'
                              ? 'badge-success'
                              : orden.estado === 'RECIBIDA'
                                ? 'badge-info'
                                : orden.estado === 'ANULADA'
                                  ? 'badge-danger'
                                  : 'badge-warning'
                          }`}
                        >
                          {orden.estado}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold">{formatCurrency(Number(orden.total))}</td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          {orden.estado === 'BORRADOR' && (
                            <button
                              className="btn btn-success btn-sm"
                              onClick={() => cambiarEstadoOrden(orden.id, 'APROBADA')}
                            >
                              ✅ Aprobar
                            </button>
                          )}
                          {orden.estado === 'APROBADA' && (
                            <button
                              className="btn btn-info btn-sm"
                              onClick={() => cambiarEstadoOrden(orden.id, 'RECIBIDA')}
                            >
                              📦 Recibir
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {vista === 'compras' && (
        <div className="card">
          <h3 className="text-lg font-semibold text-ink mb-4">🧾 Compras Registradas</h3>
          {loading ? (
            <div className="py-8 text-center text-muted">Cargando...</div>
          ) : compras.length === 0 ? (
            <div className="py-8 text-center text-muted">No hay compras registradas</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-surface">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Documento</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Proveedor</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Fecha</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Tipo</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Estado</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {compras.map((compra) => (
                    <tr key={compra.id} className="hover:bg-surface">
                      <td className="px-4 py-3 font-semibold">{compra.numeroDocumento}</td>
                      <td className="px-4 py-3">{compra.proveedor?.nombre || 'N/A'}</td>
                      <td className="px-4 py-3">{new Date(compra.fechaEmision).toLocaleDateString('es-ES')}</td>
                      <td className="px-4 py-3">{compra.tipoDocumento}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`badge ${
                            compra.estado === 'PAGADA'
                              ? 'badge-success'
                              : compra.estado === 'ANULADA'
                                ? 'badge-danger'
                                : 'badge-warning'
                          }`}
                        >
                          {compra.estado}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold">{formatCurrency(Number(compra.total))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {vista === 'nueva-orden' && (
        <div className="card">
          <h3 className="text-lg font-semibold text-ink mb-4">➕ Nueva Orden de Compra</h3>
          <form onSubmit={crearOrden} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-ink">Proveedor *</label>
                <select
                  className="select-field"
                  value={ordenForm.proveedorId}
                  onChange={(e) => setOrdenForm((prev) => ({ ...prev, proveedorId: Number(e.target.value) }))}
                  required
                >
                  <option value={0}>Seleccione un proveedor</option>
                  {proveedores.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre} ({p.ruc})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-ink">Observaciones</label>
                <input
                  className="input-field"
                  value={ordenForm.observaciones}
                  onChange={(e) => setOrdenForm((prev) => ({ ...prev, observaciones: e.target.value }))}
                  placeholder="Observaciones opcionales..."
                />
              </div>
            </div>

            <div className="card bg-surface p-4">
              <h4 className="font-semibold text-ink mb-3">Productos Disponibles</h4>
              <div className="space-y-2 mb-3">
                <input
                  type="text"
                  className="input-field"
                  placeholder="🔍 Buscar producto por nombre o código..."
                  value={busquedaProductos}
                  onChange={(e) => setBusquedaProductos(e.target.value)}
                />
              </div>
              <div className="grid gap-2 md:grid-cols-3 lg:grid-cols-4 max-h-60 overflow-y-auto">
                {productos
                  .filter((p) => {
                    if (!p.activo) return false;
                    if (!busquedaProductos.trim()) return true;
                    const busqueda = busquedaProductos.toLowerCase().trim();
                    const nombre = p.nombre?.toLowerCase() || '';
                    const codigo = p.codigo?.toLowerCase() || '';
                    return nombre.includes(busqueda) || codigo.includes(busqueda);
                  })
                  .map((producto) => (
                    <button
                      key={producto.id}
                      type="button"
                      className="btn btn-outline btn-sm text-left"
                      onClick={() => agregarProductoAlCarrito(producto)}
                    >
                      {producto.nombre}
                    </button>
                  ))}
              </div>
              {productos.filter((p) => {
                if (!p.activo) return false;
                if (!busquedaProductos.trim()) return true;
                const busqueda = busquedaProductos.toLowerCase().trim();
                const nombre = p.nombre?.toLowerCase() || '';
                const codigo = p.codigo?.toLowerCase() || '';
                return nombre.includes(busqueda) || codigo.includes(busqueda);
              }).length === 0 && busquedaProductos.trim() && (
                <p className="text-sm text-muted text-center py-4">
                  No se encontraron productos que coincidan con "{busquedaProductos}"
                </p>
              )}
            </div>

            {carritoOrden.length > 0 && (
              <div className="card bg-surface p-4">
                <h4 className="font-semibold text-ink mb-3">Productos en la Orden</h4>
                <div className="space-y-3">
                    {carritoOrden.map((item) => {
                    const productoOriginal = productos.find((p) => p.id === item.productoId);
                    const precioVenta = productoOriginal ? Number(productoOriginal.precio) : null;
                    const gananciaUnidad =
                      precioVenta != null ? precioVenta - item.precioUnitario : null;
                    const margenPorcentaje =
                      gananciaUnidad != null && item.precioUnitario > 0
                        ? (gananciaUnidad / item.precioUnitario) * 100
                        : null;
                    const unidadesTotales = item.cantidadPaquetes && item.unidadesPorPaquete
                      ? item.cantidadPaquetes * item.unidadesPorPaquete
                      : item.cantidad;
                    
                    return (
                      <div key={item.productoId} className="p-3 bg-card rounded border border-border">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1">
                            <p className="font-semibold text-ink">{item.nombre}</p>
                            <p className="text-sm text-muted mt-1">
                              Compra: {formatCurrency(item.precioUnitario)}
                              {precioVenta != null && (
                                <>
                                  {' · '}Venta: {formatCurrency(precioVenta)}
                                  {gananciaUnidad != null && (
                                    <>
                                      {' · '}Ganancia: {formatCurrency(gananciaUnidad)}{' '}
                                      ({margenPorcentaje?.toFixed(1)}%)
                                    </>
                                  )}
                                </>
                              )}
                            </p>
                          </div>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => actualizarCantidad(item.productoId, 0)}
                          >
                            🗑️
                          </button>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3">
                          <div className="space-y-1">
                            <label className="text-xs font-semibold text-muted">Cantidad de Paquetes</label>
                            <input
                              type="number"
                              min="0"
                              max="999999"
                              step="1"
                              className="input-field w-full"
                              placeholder="Ej: 10"
                              value={item.cantidadPaquetes || ''}
                              onChange={(e) => {
                                const valor = e.target.value.trim();
                                if (valor === '') {
                                  // Si está vacío, limpiar ambos campos de paquetes
                                  setCarritoOrden((prev) =>
                                    prev.map((i) =>
                                      i.productoId === item.productoId
                                        ? {
                                            ...i,
                                            cantidadPaquetes: undefined,
                                            unidadesPorPaquete: undefined,
                                          }
                                        : i,
                                    ),
                                  );
                                  return;
                                }
                                
                                const paquetes = Number(valor);
                                if (isNaN(paquetes) || paquetes < 0) {
                                  return; // Ignorar valores inválidos
                                }
                                
                                if (paquetes > 999999) {
                                  showToast('La cantidad de paquetes no puede exceder 999,999', 'error');
                                  return;
                                }
                                
                                // Si hay unidades por paquete, calcular
                                if (item.unidadesPorPaquete && item.unidadesPorPaquete > 0) {
                                  const unidades = Math.floor(paquetes * item.unidadesPorPaquete);
                                  setCarritoOrden((prev) =>
                                    prev.map((i) =>
                                      i.productoId === item.productoId
                                        ? {
                                            ...i,
                                            cantidadPaquetes: Math.floor(paquetes),
                                            cantidad: unidades,
                                            subtotal: Number((unidades * i.precioUnitario).toFixed(2)),
                                          }
                                        : i,
                                    ),
                                  );
                                } else {
                                  // Solo actualizar paquetes, mantener cantidad
                                  setCarritoOrden((prev) =>
                                    prev.map((i) =>
                                      i.productoId === item.productoId
                                        ? {
                                            ...i,
                                            cantidadPaquetes: Math.floor(paquetes),
                                          }
                                        : i,
                                    ),
                                  );
                                }
                              }}
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-semibold text-muted">Unidades por Paquete</label>
                            <input
                              type="number"
                              min="1"
                              max="999999"
                              step="1"
                              className="input-field w-full"
                              placeholder="Ej: 20"
                              value={item.unidadesPorPaquete || ''}
                              onChange={(e) => {
                                const valor = e.target.value.trim();
                                if (valor === '') {
                                  // Si está vacío, limpiar ambos campos de paquetes
                                  setCarritoOrden((prev) =>
                                    prev.map((i) =>
                                      i.productoId === item.productoId
                                        ? {
                                            ...i,
                                            cantidadPaquetes: undefined,
                                            unidadesPorPaquete: undefined,
                                          }
                                        : i,
                                    ),
                                  );
                                  return;
                                }
                                
                                const unidadesPorPaq = Number(valor);
                                if (isNaN(unidadesPorPaq) || unidadesPorPaq < 1) {
                                  return; // Ignorar valores inválidos
                                }
                                
                                if (unidadesPorPaq > 999999) {
                                  showToast('Las unidades por paquete no pueden exceder 999,999', 'error');
                                  return;
                                }
                                
                                // Si hay cantidad de paquetes, calcular
                                if (item.cantidadPaquetes && item.cantidadPaquetes > 0) {
                                  const unidades = Math.floor(item.cantidadPaquetes * unidadesPorPaq);
                                  setCarritoOrden((prev) =>
                                    prev.map((i) =>
                                      i.productoId === item.productoId
                                        ? {
                                            ...i,
                                            unidadesPorPaquete: Math.floor(unidadesPorPaq),
                                            cantidad: unidades,
                                            subtotal: Number((unidades * i.precioUnitario).toFixed(2)),
                                          }
                                        : i,
                                    ),
                                  );
                                } else {
                                  // Solo actualizar unidades por paquete, mantener cantidad
                                  setCarritoOrden((prev) =>
                                    prev.map((i) =>
                                      i.productoId === item.productoId
                                        ? {
                                            ...i,
                                            unidadesPorPaquete: Math.floor(unidadesPorPaq),
                                          }
                                        : i,
                                    ),
                                  );
                                }
                              }}
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-semibold text-muted">
                              Unidades Totales {item.cantidadPaquetes && item.unidadesPorPaquete && (
                                <span className="text-primary">(Calculado)</span>
                              )}
                            </label>
                            <input
                              type="number"
                              min="1"
                              max="9999999"
                              step="1"
                              className="input-field w-full"
                              value={unidadesTotales}
                              readOnly={!!(item.cantidadPaquetes && item.unidadesPorPaquete)}
                              onChange={(e) => {
                                // Solo permitir edición si NO hay paquetes
                                if (item.cantidadPaquetes && item.unidadesPorPaquete) {
                                  return; // No permitir edición si está calculado
                                }
                                
                                const valor = e.target.value.trim();
                                if (valor === '') {
                                  return;
                                }
                                
                                const unidades = Number(valor);
                                if (isNaN(unidades) || unidades < 1) {
                                  return;
                                }
                                
                                if (unidades > 9999999) {
                                  showToast('Las unidades totales no pueden exceder 9,999,999', 'error');
                                  return;
                                }
                                
                                setCarritoOrden((prev) =>
                                  prev.map((i) =>
                                    i.productoId === item.productoId
                                      ? {
                                          ...i,
                                          cantidad: Math.floor(unidades),
                                          cantidadPaquetes: undefined,
                                          unidadesPorPaquete: undefined,
                                          subtotal: Number((Math.floor(unidades) * i.precioUnitario).toFixed(2)),
                                        }
                                      : i,
                                  ),
                                );
                              }}
                            />
                          </div>
                        </div>
                        
                        <div className="mt-2 flex justify-end">
                          <span className="font-semibold text-primary">
                            Subtotal: {formatCurrency(item.subtotal)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-4 pt-4 border-t border-border">
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span className="font-semibold">{formatCurrency(totalesOrden.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>IGV (18%):</span>
                    <span className="font-semibold">{formatCurrency(totalesOrden.impuesto)}</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold text-primary">
                    <span>Total:</span>
                    <span>{formatCurrency(totalesOrden.total)}</span>
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3">
              <button type="button" className="btn btn-secondary" onClick={() => {
                setVista('ordenes');
                setBusquedaProductos('');
                setCarritoOrden([]);
                setOrdenForm({ proveedorId: 0, observaciones: '' });
              }}>
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary" disabled={carritoOrden.length === 0}>
                Crear Orden
              </button>
            </div>
          </form>
        </div>
      )}

      {vista === 'nueva-compra' && (
        <div className="card">
          <h3 className="text-lg font-semibold text-ink mb-4">➕ Registrar Nueva Compra</h3>
          <form onSubmit={registrarCompra} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-ink">Proveedor *</label>
                <select
                  className="select-field"
                  value={compraForm.proveedorId}
                  onChange={(e) => setCompraForm((prev) => ({ ...prev, proveedorId: Number(e.target.value) }))}
                  required
                >
                  <option value={0}>Seleccione un proveedor</option>
                  {proveedores.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre} ({p.ruc})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-ink">Orden de Compra (Opcional)</label>
                <select
                  className="select-field"
                  value={compraForm.ordenId}
                  onChange={(e) => setCompraForm((prev) => ({ ...prev, ordenId: Number(e.target.value) }))}
                >
                  <option value={0}>Sin orden</option>
                  {ordenes
                    .filter((o) => o.proveedorId === compraForm.proveedorId && o.estado !== 'ANULADA')
                    .map((o) => (
                      <option key={o.id} value={o.id}>
                        Orden #{o.id} - {formatCurrency(Number(o.total))}
                      </option>
                    ))}
                </select>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-ink">Número de Documento *</label>
                <input
                  className="input-field"
                  value={compraForm.numeroDocumento}
                  onChange={(e) => setCompraForm((prev) => ({ ...prev, numeroDocumento: e.target.value }))}
                  placeholder="F001-000001"
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-ink">Tipo de Documento *</label>
                <select
                  className="select-field"
                  value={compraForm.tipoDocumento}
                  onChange={(e) =>
                    setCompraForm((prev) => ({ ...prev, tipoDocumento: e.target.value as any }))
                  }
                  required
                >
                  <option value="FACTURA">Factura</option>
                  <option value="BOLETA">Boleta</option>
                  <option value="OTRO">Otro</option>
                </select>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-ink">Fecha de Emisión *</label>
                <input
                  type="date"
                  className="input-field"
                  value={compraForm.fechaEmision}
                  onChange={(e) => setCompraForm((prev) => ({ ...prev, fechaEmision: e.target.value }))}
                  required
                />
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-ink">Subtotal *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="input-field"
                  value={compraForm.subtotal}
                  onChange={(e) => {
                    const subtotal = Number(e.target.value);
                    const impuesto = subtotal * 0.18;
                    setCompraForm((prev) => ({
                      ...prev,
                      subtotal,
                      impuesto,
                      total: subtotal + impuesto,
                    }));
                  }}
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-ink">IGV (18%)</label>
                <input
                  type="number"
                  step="0.01"
                  className="input-field"
                  value={compraForm.impuesto}
                  readOnly
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-ink">Total</label>
                <input
                  type="number"
                  step="0.01"
                  className="input-field font-semibold"
                  value={compraForm.total}
                  readOnly
                />
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <button type="button" className="btn btn-secondary" onClick={() => setVista('compras')}>
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary">
                Registrar Compra
              </button>
            </div>
          </form>
        </div>
      )}

      <ToastStack toasts={toasts} />
    </section>
  );
}
