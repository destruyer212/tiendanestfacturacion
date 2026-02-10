import { API_BASE_URL } from './client';

export const exportacionApi = {
  exportarInventario: async (
    includeInactivos: boolean = false,
    filtros?: {
      categoriaId?: number;
      busqueda?: string;
      filtroStock?: string;
    },
  ) => {
    const token = localStorage.getItem('token');
    const params = new URLSearchParams();
    if (includeInactivos) params.append('includeInactivos', 'true');
    if (filtros?.categoriaId) params.append('categoriaId', filtros.categoriaId.toString());
    if (filtros?.busqueda) params.append('busqueda', filtros.busqueda);
    if (filtros?.filtroStock) params.append('filtroStock', filtros.filtroStock);
    const url = `${API_BASE_URL}/exportacion/inventario${params.toString() ? '?' + params.toString() : ''}`;
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      },
    });

    if (!response.ok) {
      throw new Error('Error al exportar inventario');
    }

    // Verificar el Content-Type de la respuesta
    const contentType = response.headers.get('content-type');
    console.log('Content-Type recibido:', contentType);

    // Obtener el arrayBuffer para mantener la integridad binaria del archivo Excel
    const arrayBuffer = await response.arrayBuffer();
    
    // Verificar que el buffer tenga contenido
    if (!arrayBuffer || arrayBuffer.byteLength === 0) {
      throw new Error('El archivo recibido está vacío');
    }
    
    // Crear blob con el tipo MIME correcto de Excel - FORZAR el tipo
    const blob = new Blob([arrayBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    
    // Verificar que el blob tenga el tipo correcto
    console.log('Tipo de blob:', blob.type);
    console.log('Tamaño del blob:', blob.size);
    
    // Crear URL del blob y descargar
    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    // FORZAR la extensión .xlsx en el nombre del archivo - SIN espacios ni caracteres especiales
    const filename = `inventario_${new Date().toISOString().split('T')[0]}.xlsx`;
    
    // Configurar el link correctamente
    link.href = downloadUrl;
    link.download = filename; // Esto fuerza la extensión .xlsx
    link.type = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    link.style.display = 'none';
    
    // Agregar al DOM y hacer click
    document.body.appendChild(link);
    link.click();
    
    // Limpiar inmediatamente después del click
    setTimeout(() => {
      if (document.body.contains(link)) {
        document.body.removeChild(link);
      }
      window.URL.revokeObjectURL(downloadUrl);
    }, 100);
  },

  exportarKardex: async (fechaInicio?: string, fechaFin?: string, productoId?: number) => {
    const token = localStorage.getItem('token');
    const params = new URLSearchParams();
    if (fechaInicio) params.append('fechaInicio', fechaInicio);
    if (fechaFin) params.append('fechaFin', fechaFin);
    if (productoId) params.append('productoId', productoId.toString());
    
    const url = `${API_BASE_URL}/exportacion/kardex${params.toString() ? '?' + params.toString() : ''}`;
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error('Error al exportar kardex');
    }

    const blob = await response.blob();
    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = `kardex_${new Date().toISOString().split('T')[0]}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(downloadUrl);
  },

  exportarReporteVentas: async (tipo: string, fechaInicio?: string, fechaFin?: string) => {
    const token = localStorage.getItem('token');
    const params = new URLSearchParams();
    params.append('tipo', tipo);
    if (fechaInicio) params.append('fechaInicio', fechaInicio);
    if (fechaFin) params.append('fechaFin', fechaFin);
    
    const url = `${API_BASE_URL}/exportacion/reportes/ventas?${params.toString()}`;
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error('Error al exportar reporte de ventas');
    }

    const blob = await response.blob();
    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = `reporte_${tipo}_${new Date().toISOString().split('T')[0]}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(downloadUrl);
  },

  exportarProductos: async (filtros?: {
    categoriaId?: number;
    busqueda?: string;
    activo?: boolean;
  }) => {
    const token = localStorage.getItem('token');
    const params = new URLSearchParams();
    if (filtros?.categoriaId) params.append('categoriaId', filtros.categoriaId.toString());
    if (filtros?.busqueda) params.append('busqueda', filtros.busqueda);
    if (filtros?.activo !== undefined) params.append('activo', filtros.activo.toString());
    
    const url = `${API_BASE_URL}/exportacion/productos${params.toString() ? '?' + params.toString() : ''}`;
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      },
    });

    if (!response.ok) {
      throw new Error('Error al exportar productos');
    }

    const arrayBuffer = await response.arrayBuffer();
    const blob = new Blob([arrayBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    
    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = `productos_${new Date().toISOString().split('T')[0]}.xlsx`;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      if (document.body.contains(link)) {
        document.body.removeChild(link);
      }
      window.URL.revokeObjectURL(downloadUrl);
    }, 100);
  },

  exportarClientes: async (filtros?: {
    busqueda?: string;
    tipoCliente?: string;
    activo?: boolean;
  }) => {
    const token = localStorage.getItem('token');
    const params = new URLSearchParams();
    if (filtros?.busqueda) params.append('busqueda', filtros.busqueda);
    if (filtros?.tipoCliente) params.append('tipoCliente', filtros.tipoCliente);
    if (filtros?.activo !== undefined) params.append('activo', filtros.activo.toString());
    
    const url = `${API_BASE_URL}/exportacion/clientes${params.toString() ? '?' + params.toString() : ''}`;
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      },
    });

    if (!response.ok) {
      throw new Error('Error al exportar clientes');
    }

    const arrayBuffer = await response.arrayBuffer();
    const blob = new Blob([arrayBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    
    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = `clientes_${new Date().toISOString().split('T')[0]}.xlsx`;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      if (document.body.contains(link)) {
        document.body.removeChild(link);
      }
      window.URL.revokeObjectURL(downloadUrl);
    }, 100);
  },

  exportarVentas: async (filtros?: {
    fechaInicio?: string;
    fechaFin?: string;
    clienteId?: number;
    tipoComprobante?: string;
  }) => {
    const token = localStorage.getItem('token');
    const params = new URLSearchParams();
    if (filtros?.fechaInicio) params.append('fechaInicio', filtros.fechaInicio);
    if (filtros?.fechaFin) params.append('fechaFin', filtros.fechaFin);
    if (filtros?.clienteId) params.append('clienteId', filtros.clienteId.toString());
    if (filtros?.tipoComprobante) params.append('tipoComprobante', filtros.tipoComprobante);
    
    const url = `${API_BASE_URL}/exportacion/ventas${params.toString() ? '?' + params.toString() : ''}`;
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      },
    });

    if (!response.ok) {
      throw new Error('Error al exportar ventas');
    }

    const arrayBuffer = await response.arrayBuffer();
    const blob = new Blob([arrayBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    
    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = `ventas_${new Date().toISOString().split('T')[0]}.xlsx`;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      if (document.body.contains(link)) {
        document.body.removeChild(link);
      }
      window.URL.revokeObjectURL(downloadUrl);
    }, 100);
  },

  exportarCompras: async (filtros?: {
    fechaInicio?: string;
    fechaFin?: string;
    proveedorId?: number;
    estado?: string;
  }) => {
    const token = localStorage.getItem('token');
    const params = new URLSearchParams();
    if (filtros?.fechaInicio) params.append('fechaInicio', filtros.fechaInicio);
    if (filtros?.fechaFin) params.append('fechaFin', filtros.fechaFin);
    if (filtros?.proveedorId) params.append('proveedorId', filtros.proveedorId.toString());
    if (filtros?.estado) params.append('estado', filtros.estado);
    
    const url = `${API_BASE_URL}/exportacion/compras${params.toString() ? '?' + params.toString() : ''}`;
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      },
    });

    if (!response.ok) {
      throw new Error('Error al exportar compras');
    }

    const arrayBuffer = await response.arrayBuffer();
    const blob = new Blob([arrayBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    
    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = `compras_${new Date().toISOString().split('T')[0]}.xlsx`;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      if (document.body.contains(link)) {
        document.body.removeChild(link);
      }
      window.URL.revokeObjectURL(downloadUrl);
    }, 100);
  },

  exportarAuditoria: async (filtros?: {
    fechaInicio?: string;
    fechaFin?: string;
    modulo?: string;
    accion?: string;
    exito?: boolean;
    usuarioId?: number;
  }) => {
    const token = localStorage.getItem('token');
    const params = new URLSearchParams();
    if (filtros?.fechaInicio) params.append('fechaInicio', filtros.fechaInicio);
    if (filtros?.fechaFin) params.append('fechaFin', filtros.fechaFin);
    if (filtros?.modulo) params.append('modulo', filtros.modulo);
    if (filtros?.accion) params.append('accion', filtros.accion);
    if (filtros?.exito !== undefined) params.append('exito', filtros.exito.toString());
    if (filtros?.usuarioId) params.append('usuarioId', filtros.usuarioId.toString());
    
    const url = `${API_BASE_URL}/exportacion/auditoria${params.toString() ? '?' + params.toString() : ''}`;
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      },
    });

    if (!response.ok) {
      throw new Error('Error al exportar auditoría');
    }

    const arrayBuffer = await response.arrayBuffer();
    const blob = new Blob([arrayBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    
    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = `auditoria_${new Date().toISOString().split('T')[0]}.xlsx`;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      if (document.body.contains(link)) {
        document.body.removeChild(link);
      }
      window.URL.revokeObjectURL(downloadUrl);
    }, 100);
  },
};
