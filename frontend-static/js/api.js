// Configuración de la API
const API_BASE_URL = 'http://localhost:3000/api';

// Función genérica para hacer peticiones
async function apiRequest(endpoint, options = {}) {
    try {
        // Obtener el token de autenticación del localStorage
        const token = localStorage.getItem('token');
        
        // Preparar los headers
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers,
        };
        
        // Agregar el token de autenticación si existe
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }
        
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            headers,
            ...options,
        });

        if (!response.ok) {
            // Si es un error 401, redirigir al login
            if (response.status === 401) {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                window.location.href = 'login.html';
                throw new Error('Sesión expirada. Por favor, inicia sesión nuevamente.');
            }
            
            const error = await response.json().catch(() => ({ message: 'Error en la petición' }));
            throw new Error(error.message || 'Error en la petición');
        }

        return await response.json();
    } catch (error) {
        console.error('Error en API:', error);
        throw error;
    }
}

// Funciones para Productos
const productosAPI = {
    getAll: (includeInactivos = true) => apiRequest(`/productos${includeInactivos ? '?includeInactivos=true' : ''}`),
    getById: (id) => apiRequest(`/productos/${id}`),
    getByCodigo: (codigo) => apiRequest(`/productos/codigo/${codigo}`),
    getByCodigoBarras: (codigoBarras) => apiRequest(`/productos/barras/${codigoBarras}`),
    buscarPorCodigo: (codigo) => apiRequest(`/productos/buscar/${codigo}`), // Busca por código de barras o código interno
    create: (data) => apiRequest('/productos', {
        method: 'POST',
        body: JSON.stringify(data),
    }),
    update: (id, data) => apiRequest(`/productos/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
    }),
    delete: (id) => apiRequest(`/productos/${id}`, {
        method: 'DELETE',
    }),
    toggleActivo: (id) => apiRequest(`/productos/${id}/toggle-activo`, {
        method: 'PATCH',
    }),
};

// Funciones para Categorías
const categoriasAPI = {
    getAll: () => apiRequest('/categorias'),
    getById: (id) => apiRequest(`/categorias/${id}`),
    create: (data) => apiRequest('/categorias', {
        method: 'POST',
        body: JSON.stringify(data),
    }),
    update: (id, data) => apiRequest(`/categorias/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
    }),
    delete: (id) => apiRequest(`/categorias/${id}`, {
        method: 'DELETE',
    }),
    toggleActiva: (id) => apiRequest(`/categorias/${id}/toggle-activa`, {
        method: 'PATCH',
    }),
};

// Funciones para Inventario
const inventarioAPI = {
    getCompleto: () => apiRequest('/inventario'),
    getPorCategoria: (categoriaId) => apiRequest(`/inventario/categoria/${categoriaId}`),
    getBajoStock: (limite = 10) => apiRequest(`/inventario/bajo-stock?limite=${limite}`),
};

// Funciones para Kardex
const kardexAPI = {
    getAll: (params = {}) => {
        const queryString = new URLSearchParams(params).toString();
        return apiRequest(`/kardex${queryString ? '?' + queryString : ''}`);
    },
    getByProducto: (productoId) => apiRequest(`/kardex?productoId=${productoId}`),
    getByFechaRange: (fechaInicio, fechaFin) => 
        apiRequest(`/kardex?fechaInicio=${fechaInicio}&fechaFin=${fechaFin}`),
    getKardexPorProducto: (productoId) => apiRequest(`/kardex/producto/${productoId}`),
    getResumen: (params = {}) => {
        const queryString = new URLSearchParams(params).toString();
        return apiRequest(`/kardex/resumen${queryString ? '?' + queryString : ''}`);
    },
    getById: (id) => apiRequest(`/kardex/${id}`),
    create: (data) => apiRequest('/kardex', {
        method: 'POST',
        body: JSON.stringify(data),
    }),
};

// Funciones para Clientes
const clientesAPI = {
    getAll: (includeInactivos = true) => apiRequest(`/clientes${includeInactivos ? '?includeInactivos=true' : ''}`),
    getById: (id) => apiRequest(`/clientes/${id}`),
    create: (data) => apiRequest('/clientes', {
        method: 'POST',
        body: JSON.stringify(data),
    }),
    update: (id, data) => apiRequest(`/clientes/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
    }),
    delete: (id) => apiRequest(`/clientes/${id}`, {
        method: 'DELETE',
    }),
    toggleActivo: (id) => apiRequest(`/clientes/${id}/toggle-activo`, {
        method: 'PATCH',
    }),
};

// Funciones para Ventas
const ventasAPI = {
    getAll: () => apiRequest('/ventas'),
    getById: (id) => apiRequest(`/ventas/${id}`),
    create: (data) => apiRequest('/ventas', {
        method: 'POST',
        body: JSON.stringify(data),
    }),
};

// Funciones para Caja
const cajaAPI = {
    getEstado: () => apiRequest('/caja/estado'),
    getHistorial: () => apiRequest('/caja/historial'),
    getMovimientos: (fechaInicio, fechaFin, cajaAperturaId) => {
        let url = '/caja/movimientos';
        const params = [];
        if (fechaInicio) {
            params.push(`fechaInicio=${encodeURIComponent(fechaInicio)}`);
        }
        if (fechaFin) {
            params.push(`fechaFin=${encodeURIComponent(fechaFin)}`);
        }
        if (cajaAperturaId) {
            params.push(`cajaAperturaId=${cajaAperturaId}`);
        }
        if (params.length > 0) {
            url += '?' + params.join('&');
        }
        console.log('Llamando a API:', url);
        return apiRequest(url);
    },
    abrir: (data) => apiRequest('/caja/abrir', {
        method: 'POST',
        body: JSON.stringify(data),
    }),
    cerrar: (data) => apiRequest('/caja/cerrar', {
        method: 'POST',
        body: JSON.stringify(data),
    }),
};

// Funciones para Reportes
const reportesAPI = {
    // Reportes de Ventas
    ventasDiario: (fecha) => apiRequest(`/reportes/ventas/diario?fecha=${fecha}`),
    ventasPeriodo: (fechaInicio, fechaFin) => 
        apiRequest(`/reportes/ventas/periodo?fechaInicio=${fechaInicio}&fechaFin=${fechaFin}`),
    ventasPorProducto: (fechaInicio, fechaFin) => 
        apiRequest(`/reportes/ventas/producto?fechaInicio=${fechaInicio}&fechaFin=${fechaFin}`),
    ventasPorCategoria: (fechaInicio, fechaFin) => 
        apiRequest(`/reportes/ventas/categoria?fechaInicio=${fechaInicio}&fechaFin=${fechaFin}`),
    ventasPorCliente: (fechaInicio, fechaFin) => 
        apiRequest(`/reportes/ventas/cliente?fechaInicio=${fechaInicio}&fechaFin=${fechaFin}`),
    
    // Reportes de Inventario
    productosMasVendidos: (limite = 10, fechaInicio, fechaFin) => {
        let url = `/reportes/inventario/mas-vendidos?limite=${limite}`;
        if (fechaInicio && fechaFin) {
            url += `&fechaInicio=${fechaInicio}&fechaFin=${fechaFin}`;
        }
        return apiRequest(url);
    },
    productosMenosVendidos: (limite = 10, fechaInicio, fechaFin) => {
        let url = `/reportes/inventario/menos-vendidos?limite=${limite}`;
        if (fechaInicio && fechaFin) {
            url += `&fechaInicio=${fechaInicio}&fechaFin=${fechaFin}`;
        }
        return apiRequest(url);
    },
    valorizacionInventario: () => apiRequest('/reportes/inventario/valorizacion'),
    
    // Reportes Financieros
    estadoResultados: (fechaInicio, fechaFin) => 
        apiRequest(`/reportes/financieros/estado-resultados?fechaInicio=${fechaInicio}&fechaFin=${fechaFin}`),
    flujoCaja: (fechaInicio, fechaFin) => 
        apiRequest(`/reportes/financieros/flujo-caja?fechaInicio=${fechaInicio}&fechaFin=${fechaFin}`),
    
    // Reportes de Clientes
    clientesMasFrecuentes: (limite = 10) => 
        apiRequest(`/reportes/clientes/mas-frecuentes?limite=${limite}`),
    clientesVIP: (limite = 10) => 
        apiRequest(`/reportes/clientes/vip?limite=${limite}`),
    historialCliente: (id) => 
        apiRequest(`/reportes/clientes/historial/${id}`),
};
