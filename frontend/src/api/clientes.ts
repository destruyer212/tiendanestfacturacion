import { apiRequest } from './client';

export type Cliente = {
  id: number;
  nombre: string;
  apellido?: string | null;
  telefono?: string | null;
  email?: string | null;
  direccion?: string | null;
  activo: boolean;
};

export const clientesApi = {
  getAll: (includeInactivos: boolean = true) =>
    apiRequest<Cliente[]>(`/clientes${includeInactivos ? '?includeInactivos=true' : ''}`),
  getById: (id: number) => apiRequest<Cliente>(`/clientes/${id}`),
  create: (data: Partial<Cliente>) =>
    apiRequest<Cliente>('/clientes', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (id: number, data: Partial<Cliente>) =>
    apiRequest<Cliente>(`/clientes/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  delete: (id: number) =>
    apiRequest<void>(`/clientes/${id}`, {
      method: 'DELETE',
    }),
  toggleActivo: (id: number) =>
    apiRequest<Cliente>(`/clientes/${id}/toggle-activo`, {
      method: 'PATCH',
    }),
};
