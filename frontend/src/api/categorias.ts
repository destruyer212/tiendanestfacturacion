import { apiRequest } from './client';

export type Categoria = {
  id: number;
  nombre: string;
  nombreNormalizado: string;
  descripcion?: string | null;
  activa: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CreateCategoriaDto = {
  nombre: string;
  descripcion?: string;
  activa?: boolean;
};

export type UpdateCategoriaDto = Partial<CreateCategoriaDto>;

export const categoriasApi = {
  getAll: (includeInactivas?: boolean) => {
    const params = includeInactivas ? '?includeInactivas=true' : '';
    return apiRequest<Categoria[]>(`/categorias${params}`);
  },
  buscar: (query: string) => apiRequest<Categoria[]>(`/categorias/buscar?q=${encodeURIComponent(query)}`),
  getById: (id: number) => apiRequest<Categoria>(`/categorias/${id}`),
  create: (data: CreateCategoriaDto) =>
    apiRequest<Categoria>('/categorias', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (id: number, data: UpdateCategoriaDto) =>
    apiRequest<Categoria>(`/categorias/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  toggleActiva: (id: number) =>
    apiRequest<Categoria>(`/categorias/${id}/toggle-activa`, {
      method: 'PATCH',
    }),
  delete: (id: number) =>
    apiRequest<void>(`/categorias/${id}`, {
      method: 'DELETE',
    }),
};
