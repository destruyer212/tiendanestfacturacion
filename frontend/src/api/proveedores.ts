import { apiRequest } from './client';

export type Proveedor = {
  id: number;
  ruc: string;
  nombre: string;
  contacto?: string | null;
  telefono?: string | null;
  email?: string | null;
  direccion?: string | null;
  activo: boolean;
};

export const proveedoresApi = {
  getAll: () => apiRequest<Proveedor[]>('/proveedores'),
  getById: (id: number) => apiRequest<Proveedor>(`/proveedores/${id}`),
  create: (data: Partial<Proveedor>) =>
    apiRequest<Proveedor>('/proveedores', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (id: number, data: Partial<Proveedor>) =>
    apiRequest<Proveedor>(`/proveedores/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  delete: (id: number) =>
    apiRequest<void>(`/proveedores/${id}`, {
      method: 'DELETE',
    }),
};

