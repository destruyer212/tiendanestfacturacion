import { apiRequest } from './client';
import { Producto } from './productos';

export type InventarioResumen = {
  totalProductos: number;
  totalStock: number;
  valorTotal: number;
  valorPromedio?: number;
  productosBajoStock: number;
  productosSinStock: number;
  productosSobreStock?: number;
  productosValiosos?: Array<{
    id: number;
    nombre: string;
    stock: number;
    precio: number | string;
    valorTotal: number;
  }>;
  estadisticasPorCategoria?: Array<{
    id: number;
    nombre: string;
    totalProductos: number;
    totalStock: number;
    valorTotal: number;
  }>;
};

export type InventarioResponse = {
  productos: Producto[];
  resumen: InventarioResumen;
};

export const inventarioApi = {
  getCompleto: () => apiRequest<InventarioResponse>('/inventario'),
};
