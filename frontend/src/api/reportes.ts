import { apiRequest } from './client';

export const reportesApi = {
  ventasPeriodo: (fechaInicio: string, fechaFin: string) => {
    // Agregar timestamp para evitar caché del navegador
    const timestamp = new Date().getTime();
    return apiRequest<any>(`/reportes/ventas/periodo?fechaInicio=${fechaInicio}&fechaFin=${fechaFin}&_t=${timestamp}`);
  },
  ventasPorProducto: (fechaInicio: string, fechaFin: string) =>
    apiRequest<any>(`/reportes/ventas/producto?fechaInicio=${fechaInicio}&fechaFin=${fechaFin}`),
  ventasPorCliente: (fechaInicio: string, fechaFin: string) =>
    apiRequest<any>(`/reportes/ventas/cliente?fechaInicio=${fechaInicio}&fechaFin=${fechaFin}`),
  productosMasVendidos: (limite: number, fechaInicio?: string, fechaFin?: string) => {
    let url = `/reportes/inventario/mas-vendidos?limite=${limite}`;
    if (fechaInicio && fechaFin) {
      url += `&fechaInicio=${fechaInicio}&fechaFin=${fechaFin}`;
    }
    return apiRequest<any>(url);
  },
  flujoCaja: (fechaInicio: string, fechaFin: string) =>
    apiRequest<any>(`/reportes/financieros/flujo-caja?fechaInicio=${fechaInicio}&fechaFin=${fechaFin}`),
  historialCliente: (id: number) => apiRequest<any>(`/reportes/clientes/historial/${id}`),
};
