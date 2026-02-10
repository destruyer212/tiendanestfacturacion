import { apiRequest } from './client';

export type ConfiguracionImpuesto = {
  id: number;
  nombre: string;
  codigo: string;
  porcentaje: number;
  activo: boolean;
  descripcion?: string | null;
  aplicaPorDefecto: boolean;
  createdAt: string;
  updatedAt: string;
};

export type MetodoPago = {
  id: number;
  nombre: string;
  codigo: string;
  tipo: 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA' | 'CHEQUE' | 'CREDITO' | 'MONEDERO' | 'OTRO';
  activo: boolean;
  requiereReferencia: boolean;
  permiteCambio: boolean;
  descripcion?: string | null;
  orden: number;
  createdAt: string;
  updatedAt: string;
};

export type ConfiguracionImpresora = {
  id: number;
  nombre: string;
  tipo: 'TERMICA' | 'A4' | 'ETIQUETA';
  activa: boolean;
  nombreImpresora?: string | null;
  anchoPapel: number;
  altoPapel: number;
  margenSuperior: number;
  margenInferior: number;
  margenIzquierdo: number;
  margenDerecho: number;
  fuente: string;
  tamanoFuente: number;
  cortarAutomatico: boolean;
  abrirCajon: boolean;
  plantilla?: string | null;
  configuracion?: Record<string, any> | null;
  createdAt: string;
  updatedAt: string;
};

export type ConfiguracionSecreta = {
  id: number;
  key: string;
  label: string;
  description?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CreateImpuestoDto = {
  nombre: string;
  codigo: string;
  porcentaje: number;
  activo?: boolean;
  descripcion?: string;
  aplicaPorDefecto?: boolean;
};

export type UpdateImpuestoDto = Partial<CreateImpuestoDto>;

export type CreateMetodoPagoDto = {
  nombre: string;
  codigo: string;
  tipo: MetodoPago['tipo'];
  activo?: boolean;
  requiereReferencia?: boolean;
  permiteCambio?: boolean;
  descripcion?: string;
  orden?: number;
};

export type UpdateMetodoPagoDto = Partial<CreateMetodoPagoDto>;

export type CreateImpresoraDto = {
  nombre: string;
  tipo: ConfiguracionImpresora['tipo'];
  activa?: boolean;
  nombreImpresora?: string;
  anchoPapel?: number;
  altoPapel?: number;
  margenSuperior?: number;
  margenInferior?: number;
  margenIzquierdo?: number;
  margenDerecho?: number;
  fuente?: string;
  tamanoFuente?: number;
  cortarAutomatico?: boolean;
  abrirCajon?: boolean;
  plantilla?: string;
  configuracion?: Record<string, any>;
};

export type UpdateImpresoraDto = Partial<CreateImpresoraDto>;

export type CreateSecretoDto = {
  key: string;
  label: string;
  token: string;
  description?: string;
};

export type UpdateSecretoDto = {
  label?: string;
  description?: string;
  token?: string;
};

export const configuracionApi = {
  // Impuestos
  impuestos: {
    getAll: () => apiRequest<ConfiguracionImpuesto[]>('/configuracion/impuestos'),
    getActivos: () => apiRequest<ConfiguracionImpuesto[]>('/configuracion/impuestos/activos'),
    getPorDefecto: () => apiRequest<ConfiguracionImpuesto | null>('/configuracion/impuestos/por-defecto'),
    getById: (id: number) => apiRequest<ConfiguracionImpuesto>(`/configuracion/impuestos/${id}`),
    create: (data: CreateImpuestoDto) =>
      apiRequest<ConfiguracionImpuesto>('/configuracion/impuestos', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (id: number, data: UpdateImpuestoDto) =>
      apiRequest<ConfiguracionImpuesto>(`/configuracion/impuestos/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    delete: (id: number) =>
      apiRequest<void>(`/configuracion/impuestos/${id}`, {
        method: 'DELETE',
      }),
  },

  // Métodos de Pago
  metodosPago: {
    getAll: () => apiRequest<MetodoPago[]>('/configuracion/metodos-pago'),
    getActivos: () => apiRequest<MetodoPago[]>('/configuracion/metodos-pago/activos'),
    getById: (id: number) => apiRequest<MetodoPago>(`/configuracion/metodos-pago/${id}`),
    create: (data: CreateMetodoPagoDto) =>
      apiRequest<MetodoPago>('/configuracion/metodos-pago', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (id: number, data: UpdateMetodoPagoDto) =>
      apiRequest<MetodoPago>(`/configuracion/metodos-pago/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    delete: (id: number) =>
      apiRequest<void>(`/configuracion/metodos-pago/${id}`, {
        method: 'DELETE',
      }),
  },

  // Impresoras
  impresoras: {
    getAll: () => apiRequest<ConfiguracionImpresora[]>('/configuracion/impresoras'),
    getActivas: () => apiRequest<ConfiguracionImpresora[]>('/configuracion/impresoras/activas'),
    getByTipo: (tipo: string) => apiRequest<ConfiguracionImpresora[]>(`/configuracion/impresoras/tipo/${tipo}`),
    getById: (id: number) => apiRequest<ConfiguracionImpresora>(`/configuracion/impresoras/${id}`),
    create: (data: CreateImpresoraDto) =>
      apiRequest<ConfiguracionImpresora>('/configuracion/impresoras', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (id: number, data: UpdateImpresoraDto) =>
      apiRequest<ConfiguracionImpresora>(`/configuracion/impresoras/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    delete: (id: number) =>
      apiRequest<void>(`/configuracion/impresoras/${id}`, {
        method: 'DELETE',
      }),
  },

  // Secretos / API Keys
  secretos: {
    getAll: () => apiRequest<ConfiguracionSecreta[]>('/configuracion/secretos'),
    create: (data: CreateSecretoDto) =>
      apiRequest<ConfiguracionSecreta>('/configuracion/secretos', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (id: number, data: UpdateSecretoDto) =>
      apiRequest<ConfiguracionSecreta>(`/configuracion/secretos/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
  },
};
