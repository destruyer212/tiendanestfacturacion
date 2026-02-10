import { apiRequest } from './client';
import { Producto } from './productos';

export type KardexMovimiento = {
  id: number;
  productoId: number;
  producto?: Producto | null;
  tipo: 'ENTRADA' | 'SALIDA' | 'AJUSTE';
  cantidad: number;
  stockAnterior: number;
  stockNuevo: number;
  precioUnitario?: number | string | null;
  motivo?: string | null;
  referencia?: string | null;
  fecha: string;
};

export type KardexResumen = {
  totalMovimientos?: number;
  totalEntradas?: number;
  totalSalidas?: number;
  valorTotalEntradas?: number;
  valorTotalSalidas?: number;
};

export type KardexResponse = {
  movimientos?: KardexMovimiento[];
  resumen?: KardexResumen;
};

export type KardexCreateInput = {
  productoId: number;
  tipo: 'ENTRADA' | 'SALIDA' | 'AJUSTE';
  cantidad: number;
  precioUnitario?: number;
  motivo?: string;
  referencia?: string;
};

export const kardexApi = {
  getAll: (params?: Record<string, string | number | undefined>) => {
    const query = params
      ? new URLSearchParams(
          Object.entries(params)
            .filter(([, value]) => value !== undefined && value !== '')
            .map(([key, value]) => [key, String(value)]),
        ).toString()
      : '';
    return apiRequest<KardexResponse | KardexMovimiento[]>(
      `/kardex${query ? `?${query}` : ''}`,
    );
  },
  getByProducto: (productoId: number | string) =>
    apiRequest<KardexMovimiento[]>(`/kardex?productoId=${productoId}`),
  getByFechaRange: (fechaInicio: string, fechaFin: string) =>
    apiRequest<KardexMovimiento[]>(`/kardex?fechaInicio=${fechaInicio}&fechaFin=${fechaFin}`),
  create: (data: KardexCreateInput) =>
    apiRequest<KardexMovimiento>('/kardex', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};
