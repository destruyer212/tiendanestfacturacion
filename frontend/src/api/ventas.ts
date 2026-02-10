import { apiRequest } from './client';

export type VentaDetalleInput = {
  productoId: number;
  cantidad: number;
  precioUnitario: number;
};

export type PagoVentaInput = {
  metodoPago: string;
  monto: number;
  referencia?: string | null;
};

export type VentaCreateInput = {
  detalles: VentaDetalleInput[];
  metodoPago?: string; // Mantener para compatibilidad
  pagos?: PagoVentaInput[]; // Pagos múltiples
  clienteId?: number;
  observaciones?: string;
};

export type PagoVentaResponse = {
  id: number;
  metodoPago: string;
  monto: number | string;
  referencia: string | null;
  createdAt: string;
};

export type DetalleVentaResponse = {
  id: number;
  productoId: number;
  cantidad: number;
  precioUnitario: number | string;
  subtotal: number | string;
  producto?: {
    id: number;
    nombre: string;
    codigo?: string;
    codigoBarras?: string;
  };
};

export type VentaResponse = {
  id: number;
  numeroFactura: string;
  tipoComprobante: 'BOLETA' | 'FACTURA' | 'BOLETA_SIMPLE';
  subtotal: number | string;
  impuesto: number | string;
  total: number | string;
  metodoPago?: string | null;
  observaciones?: string | null;
  estado?: 'ACTIVA' | 'ANULADA';
  clienteId?: number | null;
  cliente?: {
    id: number;
    nombre: string;
    apellido?: string;
    telefono?: string;
    email?: string;
    direccion?: string;
  };
  detalles?: DetalleVentaResponse[];
  pagos?: PagoVentaResponse[];
  createdAt: string;
  updatedAt: string;
};

export const ventasApi = {
  create: (data: VentaCreateInput) =>
    apiRequest<VentaResponse>('/ventas', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  
  getById: (id: number) =>
    apiRequest<VentaResponse>(`/ventas/${id}`, {
      method: 'GET',
    }),
  
  getByNumeroFactura: (numeroFactura: string) =>
    apiRequest<VentaResponse>(`/ventas/factura/${numeroFactura}`, {
      method: 'GET',
    }),
  
  anular: (id: number, motivo?: string) =>
    apiRequest<VentaResponse>(`/ventas/${id}/anular`, {
      method: 'PATCH',
      body: JSON.stringify({ motivo }),
    }),
};
