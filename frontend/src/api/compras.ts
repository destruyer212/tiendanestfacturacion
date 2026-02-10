import { apiRequest } from './client';

export type EstadoOrdenCompra = 'BORRADOR' | 'APROBADA' | 'RECIBIDA' | 'ANULADA';
export type EstadoCompra = 'PENDIENTE' | 'PAGADA' | 'ANULADA';
export type TipoDocumentoCompra = 'FACTURA' | 'BOLETA' | 'OTRO';

export type DetalleOrdenCompra = {
  id?: number;
  productoId: number;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  cantidadPaquetes?: number | null;
  unidadesPorPaquete?: number | null;
  producto?: {
    id: number;
    nombre: string;
    codigo?: string;
  };
};

export type OrdenCompra = {
  id: number;
  proveedorId: number;
  proveedor?: {
    id: number;
    nombre: string;
    ruc: string;
  };
  fecha: string;
  estado: EstadoOrdenCompra;
  observaciones?: string;
  subtotal: number;
  impuesto: number;
  total: number;
  detalles: DetalleOrdenCompra[];
  createdAt: string;
  updatedAt: string;
};

export type Compra = {
  id: number;
  proveedorId: number;
  proveedor?: {
    id: number;
    nombre: string;
    ruc: string;
  };
  ordenId?: number;
  orden?: OrdenCompra;
  numeroDocumento: string;
  tipoDocumento: TipoDocumentoCompra;
  fechaEmision: string;
  fechaRegistro: string;
  subtotal: number;
  impuesto: number;
  total: number;
  estado: EstadoCompra;
  createdAt: string;
  updatedAt: string;
};

export type PagoProveedor = {
  id: number;
  proveedorId: number;
  compraId?: number;
  fecha: string;
  monto: number;
  metodoPago: string;
  referencia?: string;
  observaciones?: string;
};

export type EstadoCuentaProveedor = {
  proveedor: {
    id: number;
    nombre: string;
    ruc: string;
  };
  totalCompras: number;
  totalPagos: number;
  saldo: number;
  compras: Compra[];
  pagos: PagoProveedor[];
};

export type CreateDetalleOrdenDto = {
  productoId: number;
  cantidad: number;
  precioUnitario: number;
  cantidadPaquetes?: number;
  unidadesPorPaquete?: number;
};

export type CreateOrdenCompraDto = {
  proveedorId: number;
  observaciones?: string;
  estado?: EstadoOrdenCompra;
  detalles: CreateDetalleOrdenDto[];
};

export type UpdateOrdenEstadoDto = {
  estado: EstadoOrdenCompra;
};

export type CreateCompraDto = {
  proveedorId: number;
  ordenId?: number;
  numeroDocumento: string;
  tipoDocumento: TipoDocumentoCompra;
  fechaEmision: string;
  subtotal: number;
  impuesto: number;
  total: number;
  estado?: EstadoCompra;
};

export type CreatePagoProveedorDto = {
  proveedorId: number;
  compraId?: number;
  fecha?: string;
  monto: number;
  metodoPago: string;
  referencia?: string;
  observaciones?: string;
};

export const comprasApi = {
  // Órdenes de compra
  crearOrden: (data: CreateOrdenCompraDto) =>
    apiRequest<OrdenCompra>('/compras/ordenes', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  listarOrdenes: () => apiRequest<OrdenCompra[]>('/compras/ordenes'),
  obtenerOrden: (id: number) => apiRequest<OrdenCompra>(`/compras/ordenes/${id}`),
  actualizarEstadoOrden: (id: number, data: UpdateOrdenEstadoDto) =>
    apiRequest<OrdenCompra>(`/compras/ordenes/${id}/estado`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  // Compras (facturas)
  registrarCompra: (data: CreateCompraDto) =>
    apiRequest<Compra>('/compras', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  listarCompras: () => apiRequest<Compra[]>('/compras'),
  obtenerCompra: (id: number) => apiRequest<Compra>(`/compras/${id}`),

  // Pagos
  registrarPago: (data: CreatePagoProveedorDto) =>
    apiRequest<PagoProveedor>('/compras/pagos', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  estadoCuenta: (proveedorId: number) =>
    apiRequest<EstadoCuentaProveedor>(`/compras/estado-cuenta/${proveedorId}`),
};
