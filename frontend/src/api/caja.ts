import { API_BASE_URL } from './client';

export type TipoMovimientoCaja = 'INGRESO' | 'EGRESO';
export type OrigenMovimientoCaja = 'VENTA' | 'AJUSTE' | 'TRANSFERENCIA';

export type CajaApertura = {
  id: number;
  fechaApertura: string;
  fechaCierre: string | null;
  montoInicial: number;
  montoFinal: number | null;
  estado: 'ABIERTA' | 'CERRADA';
  usuarioId: number | null;
  observaciones: string | null;
};

export type CajaMovimiento = {
  id: number;
  ventaId: number | null;
  cajaAperturaId: number | null;
  tipo: TipoMovimientoCaja;
  metodoPago: string;
  monto: number;
  referencia: string | null;
  origen: OrigenMovimientoCaja;
  usuarioId: number | null;
  usuarioNombre: string | null;
  fecha: string;
  venta?: {
    id: number;
    numeroFactura: string;
    estado?: 'ACTIVA' | 'ANULADA';
  } | null;
};

export type ArqueoCaja = {
  apertura: CajaApertura;
  movimientos: CajaMovimiento[];
  resumen: {
    montoInicial: number;
    totalIngresos: number;
    totalEgresos: number;
    saldoEsperado: number;
    ventasEfectivo: number;
    ventasTarjeta: number;
    ventasTransferencia: number;
    totalVentas: number;
    totalCaja: number;
  };
};

export type RegistrarMovimientoDto = {
  tipo: TipoMovimientoCaja;
  metodoPago: string;
  monto: number;
  referencia?: string;
  concepto?: string;
  origen?: OrigenMovimientoCaja;
};

import { apiRequest } from './client';

export const cajaApi = {
  getEstado: async (): Promise<CajaApertura | null> => {
    const timestamp = new Date().getTime();
    return apiRequest<CajaApertura | null>(`/caja/estado?_t=${timestamp}`);
  },

  getHistorial: async (): Promise<CajaApertura[]> => {
    const timestamp = new Date().getTime();
    return apiRequest<CajaApertura[]>(`/caja/historial?_t=${timestamp}`);
  },

  getMovimientos: async (
    fechaInicio?: string,
    fechaFin?: string,
    cajaAperturaId?: number,
  ): Promise<CajaMovimiento[]> => {
    const params = new URLSearchParams();
    if (fechaInicio) params.append('fechaInicio', fechaInicio);
    if (fechaFin) params.append('fechaFin', fechaFin);
    if (cajaAperturaId) params.append('cajaAperturaId', cajaAperturaId.toString());
    const timestamp = new Date().getTime();
    params.append('_t', timestamp.toString());
    return apiRequest<CajaMovimiento[]>(`/caja/movimientos?${params.toString()}`);
  },

  getArqueo: async (cajaAperturaId?: number): Promise<ArqueoCaja | null> => {
    const params = new URLSearchParams();
    if (cajaAperturaId) params.append('cajaAperturaId', cajaAperturaId.toString());
    const timestamp = new Date().getTime();
    params.append('_t', timestamp.toString());
    return apiRequest<ArqueoCaja | null>(`/caja/arqueo?${params.toString()}`);
  },

  abrirCaja: async (montoInicial: number, observaciones?: string): Promise<CajaApertura> => {
    return apiRequest<CajaApertura>('/caja/abrir', {
      method: 'POST',
      body: JSON.stringify({ montoInicial, observaciones }),
    });
  },

  cerrarCaja: async (montoFinal: number, observaciones?: string): Promise<CajaApertura> => {
    return apiRequest<CajaApertura>('/caja/cerrar', {
      method: 'POST',
      body: JSON.stringify({ montoFinal, observaciones }),
    });
  },

  registrarMovimiento: async (dto: RegistrarMovimientoDto): Promise<CajaMovimiento> => {
    return apiRequest<CajaMovimiento>('/caja/movimientos', {
      method: 'POST',
      body: JSON.stringify(dto),
    });
  },
};
