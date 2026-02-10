import { apiRequest } from './client';
import { Categoria } from './categorias';

export type Producto = {
  id: number;
  nombre: string;
  descripcion?: string | null;
  // Precio de venta
  precio: number | string;
  // Último precio de compra (costo). Puede ser null si aún no se ha registrado ninguna compra.
  precioCompra?: number | string | null;
  stock: number;
  codigo?: string | null;
  codigoBarras?: string | null;
  activo: boolean;
  categoriaId?: number | null;
  categoria?: Categoria | null;
};

export const productosApi = {
  getAll: (includeInactivos: boolean = true) =>
    apiRequest<Producto[]>(`/productos${includeInactivos ? '?includeInactivos=true' : ''}`),
  buscarPorCodigo: (codigo: string) =>
    apiRequest<Producto>(`/productos/buscar/${encodeURIComponent(codigo)}`),
  getById: (id: number) => apiRequest<Producto>(`/productos/${id}`),
  create: (data: Partial<Producto>) =>
    apiRequest<Producto>('/productos', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (id: number, data: Partial<Producto>) =>
    apiRequest<Producto>(`/productos/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  delete: (id: number) =>
    apiRequest<void>(`/productos/${id}`, {
      method: 'DELETE',
    }),
  toggleActivo: (id: number) =>
    apiRequest<Producto>(`/productos/${id}/toggle-activo`, {
      method: 'PATCH',
    }),
};
