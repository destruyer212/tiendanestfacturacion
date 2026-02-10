// Gestión de Reportes con Chart.js
let chartPrincipal = null;
let chartTopProductos = null;

document.addEventListener('DOMContentLoaded', () => {
    // Establecer fechas por defecto (último mes)
    const hoy = new Date();
    const haceUnMes = new Date();
    haceUnMes.setMonth(haceUnMes.getMonth() - 1);
    
    document.getElementById('fechaInicio').value = haceUnMes.toISOString().split('T')[0];
    document.getElementById('fechaFin').value = hoy.toISOString().split('T')[0];
    
    cargarReportes();
});

async function cargarReportes() {
    try {
        const fechaInicio = document.getElementById('fechaInicio').value;
        const fechaFin = document.getElementById('fechaFin').value;
        const tipoReporte = document.getElementById('tipoReporte').value;
        
        if (!fechaInicio || !fechaFin) {
            mostrarError('Por favor seleccione un rango de fechas');
            return;
        }
        
        // Cargar datos según el tipo de reporte
        await cargarDatosReporte(tipoReporte, fechaInicio, fechaFin);
    } catch (error) {
        console.error('Error al cargar reportes:', error);
        mostrarError('Error al cargar reportes: ' + error.message);
    }
}

async function cargarDatosReporte(tipo, fechaInicio, fechaFin) {
    try {
        let datos = {};
        
        switch(tipo) {
            case 'ventas':
                datos = await reportesAPI.ventasPeriodo(fechaInicio, fechaFin);
                mostrarReporteVentas(datos);
                break;
            case 'productos':
                datos = await reportesAPI.ventasPorProducto(fechaInicio, fechaFin);
                mostrarReporteProductos(datos);
                break;
            case 'clientes':
                datos = await reportesAPI.ventasPorCliente(fechaInicio, fechaFin);
                mostrarReporteClientes(datos);
                break;
            case 'inventario':
                datos = await reportesAPI.productosMasVendidos(10, fechaInicio, fechaFin);
                mostrarReporteInventario(datos);
                break;
            case 'caja':
                datos = await reportesAPI.flujoCaja(fechaInicio, fechaFin);
                mostrarReporteCaja(datos);
                break;
            default:
                datos = await reportesAPI.ventasPeriodo(fechaInicio, fechaFin);
                mostrarReporteVentas(datos);
        }
    } catch (error) {
        console.error('Error:', error);
        mostrarError('Error al cargar datos del reporte');
    }
}

function mostrarReporteVentas(datos) {
    // Actualizar resumen
    if (datos.resumen) {
        document.getElementById('totalVentas').textContent = `S/ ${datos.resumen.totalIngresos.toFixed(2)}`;
        document.getElementById('totalProductos').textContent = datos.resumen.totalProductos || 0;
        document.getElementById('totalClientes').textContent = datos.resumen.totalClientes || 0;
        document.getElementById('promedioVenta').textContent = `S/ ${datos.resumen.ticketPromedio.toFixed(2)}`;
    }
    
    // Gráfico de ventas por día
    if (datos.ventasPorDia && datos.ventasPorDia.length > 0) {
        crearGraficoVentasPorDia(datos.ventasPorDia);
    }
    
    // Top productos
    const fechaInicio = document.getElementById('fechaInicio').value;
    const fechaFin = document.getElementById('fechaFin').value;
    cargarTopProductos(fechaInicio, fechaFin);
    
    // Tabla de ventas
    mostrarTablaVentas(datos.ventas || []);
}

function mostrarReporteProductos(datos) {
    document.getElementById('tituloGrafico').textContent = '📊 Ventas por Producto';
    document.getElementById('tituloTabla').textContent = '📋 Productos Más Vendidos';
    
    // Gráfico de productos
    crearGraficoProductos(datos);
    
    // Tabla de productos
    mostrarTablaProductos(datos);
}

function mostrarReporteClientes(datos) {
    document.getElementById('tituloGrafico').textContent = '📊 Ventas por Cliente';
    document.getElementById('tituloTabla').textContent = '📋 Clientes';
    
    // Calcular resumen
    const totalClientes = datos.length;
    const totalGastado = datos.reduce((acc, c) => acc + parseFloat(c.totalGastado || 0), 0);
    const promedioTicket = datos.length > 0 ? totalGastado / datos.length : 0;
    
    document.getElementById('totalVentas').textContent = `S/ ${totalGastado.toFixed(2)}`;
    document.getElementById('totalClientes').textContent = totalClientes;
    document.getElementById('promedioVenta').textContent = `S/ ${promedioTicket.toFixed(2)}`;
    
    // Gráfico de clientes
    crearGraficoClientes(datos);
    
    // Tabla de clientes
    mostrarTablaClientes(datos);
}

function mostrarReporteInventario(datos) {
    document.getElementById('tituloGrafico').textContent = '📊 Productos Más Vendidos';
    document.getElementById('tituloTabla').textContent = '📋 Top Productos';
    
    // Gráfico de inventario
    crearGraficoProductos(datos);
    
    // Tabla de productos
    mostrarTablaProductos(datos);
}

function mostrarReporteCaja(datos) {
    document.getElementById('tituloGrafico').textContent = '📊 Flujo de Caja';
    document.getElementById('tituloTabla').textContent = '📋 Movimientos por Método de Pago';
    
    // Gráfico de flujo de caja
    crearGraficoFlujoCaja(datos);
    
    // Tabla de métodos de pago
    mostrarTablaCaja(datos);
}

// ========== GRÁFICOS ==========

function crearGraficoVentasPorDia(datos) {
    const canvas = document.getElementById('graficoPrincipal');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    // Destruir gráfico anterior si existe
    if (chartPrincipal) {
        chartPrincipal.destroy();
    }
    
    const labels = datos.map(d => {
        const fecha = new Date(d.fecha);
        return fecha.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
    });
    const montos = datos.map(d => parseFloat(d.monto));
    
    chartPrincipal = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Ventas (S/)',
                data: montos,
                borderColor: 'rgb(59, 130, 246)',
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return 'S/ ' + context.parsed.y.toFixed(2);
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return 'S/ ' + value.toFixed(0);
                        }
                    }
                }
            }
        }
    });
}

function crearGraficoProductos(datos) {
    const canvas = document.getElementById('graficoPrincipal');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    if (chartPrincipal) {
        chartPrincipal.destroy();
    }
    
    const top10 = datos.slice(0, 10);
    const labels = top10.map(d => d.producto_nombre || d.nombre || 'Sin nombre');
    const valores = top10.map(d => parseFloat(d.totalVendido || d.totalCantidad || 0));
    
    chartPrincipal = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Cantidad Vendida',
                data: valores,
                backgroundColor: 'rgba(59, 130, 246, 0.8)',
                borderColor: 'rgb(59, 130, 246)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true
                }
            },
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}

function crearGraficoClientes(datos) {
    const canvas = document.getElementById('graficoPrincipal');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    if (chartPrincipal) {
        chartPrincipal.destroy();
    }
    
    const top10 = datos.slice(0, 10);
    const labels = top10.map(d => `${d.cliente_nombre || ''} ${d.cliente_apellido || ''}`.trim() || 'Cliente');
    const valores = top10.map(d => parseFloat(d.totalGastado || 0));
    
    chartPrincipal = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Total Gastado (S/)',
                data: valores,
                backgroundColor: 'rgba(139, 92, 246, 0.8)',
                borderColor: 'rgb(139, 92, 246)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return 'S/ ' + context.parsed.y.toFixed(2);
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return 'S/ ' + value.toFixed(0);
                        }
                    }
                }
            }
        }
    });
}

function crearGraficoFlujoCaja(datos) {
    const canvas = document.getElementById('graficoPrincipal');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    if (chartPrincipal) {
        chartPrincipal.destroy();
    }
    
    const ingresos = datos.ingresos || {};
    const labels = Object.keys(ingresos);
    const valores = Object.values(ingresos);
    
    chartPrincipal = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: valores,
                backgroundColor: [
                    'rgba(16, 185, 129, 0.8)',
                    'rgba(59, 130, 246, 0.8)',
                    'rgba(139, 92, 246, 0.8)',
                    'rgba(245, 158, 11, 0.8)',
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom'
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return context.label + ': S/ ' + context.parsed.toFixed(2);
                        }
                    }
                }
            }
        }
    });
}

// ========== TABLAS ==========

function mostrarTablaVentas(ventas) {
    const tbody = document.getElementById('tablaReportes');
    const encabezado = document.getElementById('encabezadoTabla');
    
    encabezado.innerHTML = `
        <th>Fecha</th>
        <th>N° Factura</th>
        <th>Cliente</th>
        <th>Productos</th>
        <th>Total</th>
        <th>Método Pago</th>
        <th>Acciones</th>
    `;
    
    if (ventas.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; padding: 3rem; color: var(--text-light);">
                    No hay ventas en el período seleccionado
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = ventas.map(venta => {
        const fecha = new Date(venta.createdAt).toLocaleDateString('es-ES');
        const cliente = venta.cliente ? `${venta.cliente.nombre} ${venta.cliente.apellido || ''}`.trim() : 'Cliente General';
        const productos = venta.detalles ? venta.detalles.length : 0;
        const total = parseFloat(venta.total || 0);
        
        return `
            <tr>
                <td>${fecha}</td>
                <td><strong>${venta.numeroFactura || '-'}</strong></td>
                <td>${cliente}</td>
                <td>${productos}</td>
                <td><strong>S/ ${total.toFixed(2)}</strong></td>
                <td><span class="badge badge-info">${venta.metodoPago || 'EFECTIVO'}</span></td>
                <td>
                    <button class="btn btn-icon btn-primary" onclick="verDetalleVenta(${venta.id})" title="Ver detalle">👁️</button>
                </td>
            </tr>
        `;
    }).join('');
}

function mostrarTablaProductos(productos) {
    const tbody = document.getElementById('tablaReportes');
    const encabezado = document.getElementById('encabezadoTabla');
    
    encabezado.innerHTML = `
        <th>Producto</th>
        <th>Código</th>
        <th>Cantidad Vendida</th>
        <th>Total Ventas</th>
        <th>Acciones</th>
    `;
    
    if (productos.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" style="text-align: center; padding: 3rem; color: var(--text-light);">
                    No hay datos disponibles
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = productos.map(prod => {
        const nombre = prod.producto_nombre || prod.nombre || 'Sin nombre';
        const codigo = prod.producto_codigo || prod.codigo || '-';
        const cantidad = parseFloat(prod.totalCantidad || prod.totalVendido || 0);
        const total = parseFloat(prod.totalVentas || prod.totalIngresos || 0);
        const id = prod.producto_id || prod.id;
        
        return `
            <tr>
                <td><strong>${nombre}</strong></td>
                <td>${codigo}</td>
                <td>${cantidad.toFixed(0)}</td>
                <td><strong>S/ ${total.toFixed(2)}</strong></td>
                <td>
                    <button class="btn btn-icon btn-primary" onclick="verDetalleProducto(${id})" title="Ver detalle">👁️</button>
                </td>
            </tr>
        `;
    }).join('');
}

function mostrarTablaClientes(clientes) {
    const tbody = document.getElementById('tablaReportes');
    const encabezado = document.getElementById('encabezadoTabla');
    
    encabezado.innerHTML = `
        <th>Cliente</th>
        <th>Email</th>
        <th>Total Compras</th>
        <th>Total Gastado</th>
        <th>Ticket Promedio</th>
        <th>Acciones</th>
    `;
    
    if (clientes.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; padding: 3rem; color: var(--text-light);">
                    No hay datos disponibles
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = clientes.map(cliente => {
        const nombre = `${cliente.cliente_nombre || ''} ${cliente.cliente_apellido || ''}`.trim() || 'Cliente';
        const email = cliente.cliente_email || '-';
        const compras = parseInt(cliente.totalCompras || 0);
        const gastado = parseFloat(cliente.totalGastado || 0);
        const promedio = parseFloat(cliente.ticketPromedio || 0);
        const id = cliente.cliente_id || cliente.id;
        
        return `
            <tr>
                <td><strong>${nombre}</strong></td>
                <td>${email}</td>
                <td>${compras}</td>
                <td><strong>S/ ${gastado.toFixed(2)}</strong></td>
                <td>S/ ${promedio.toFixed(2)}</td>
                <td>
                    <button class="btn btn-icon btn-primary" onclick="verHistorialCliente(${id})" title="Ver historial">👁️</button>
                </td>
            </tr>
        `;
    }).join('');
}

function mostrarTablaCaja(datos) {
    const tbody = document.getElementById('tablaReportes');
    const encabezado = document.getElementById('encabezadoTabla');
    
    encabezado.innerHTML = `
        <th>Método de Pago</th>
        <th>Total Ingresos</th>
        <th>Porcentaje</th>
    `;
    
    const ingresos = datos.ingresos || {};
    const total = datos.totalIngresos || 0;
    
    if (Object.keys(ingresos).length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="3" style="text-align: center; padding: 3rem; color: var(--text-light);">
                    No hay datos disponibles
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = Object.entries(ingresos).map(([metodo, monto]) => {
        const porcentaje = total > 0 ? ((monto / total) * 100).toFixed(1) : 0;
        return `
            <tr>
                <td><strong>${metodo}</strong></td>
                <td><strong>S/ ${parseFloat(monto).toFixed(2)}</strong></td>
                <td>${porcentaje}%</td>
            </tr>
        `;
    }).join('');
}

// ========== TOP PRODUCTOS ==========

async function cargarTopProductos(fechaInicio, fechaFin) {
    try {
        const productos = await reportesAPI.productosMasVendidos(5, fechaInicio, fechaFin);
        mostrarTopProductos(productos);
    } catch (error) {
        console.error('Error al cargar top productos:', error);
    }
}

function mostrarTopProductos(productos) {
    const container = document.getElementById('topProductos');
    
    if (!productos || productos.length === 0) {
        container.innerHTML = '<p style="color: var(--text-light); text-align: center; padding: 2rem;">No hay datos</p>';
        return;
    }
    
    container.innerHTML = productos.map((prod, index) => {
        const nombre = prod.producto_nombre || prod.nombre || 'Sin nombre';
        const cantidad = parseFloat(prod.totalCantidad || prod.totalVendido || 0);
        const total = parseFloat(prod.totalVentas || prod.totalIngresos || 0);
        
        return `
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 1rem; border-bottom: 1px solid var(--border-color);">
                <div style="display: flex; align-items: center; gap: 1rem;">
                    <span style="font-size: 1.5rem; font-weight: 700; color: var(--primary-color);">#${index + 1}</span>
                    <div>
                        <strong>${nombre}</strong>
                        <p style="margin: 0.25rem 0 0 0; color: var(--text-light); font-size: 0.875rem;">
                            ${cantidad.toFixed(0)} unidades • S/ ${total.toFixed(2)}
                        </p>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// ========== FUNCIONES AUXILIARES ==========

function cambiarTipoReporte() {
    const tipo = document.getElementById('tipoReporte').value;
    const titulos = {
        ventas: '📊 Ventas por Día',
        productos: '📊 Productos Más Vendidos',
        clientes: '📊 Ventas por Cliente',
        inventario: '📊 Productos Más Vendidos',
        caja: '📊 Flujo de Caja'
    };
    document.getElementById('tituloGrafico').textContent = titulos[tipo] || '📊 Reporte';
    cargarReportes();
}

function aplicarFiltros() {
    cargarReportes();
}

function generarReporte() {
    cargarReportes();
}

function exportarReporte() {
    const tipo = document.getElementById('tipoReporte').value;
    const fechaInicio = document.getElementById('fechaInicio').value;
    const fechaFin = document.getElementById('fechaFin').value;
    
    // Crear CSV básico
    const tabla = document.getElementById('tablaReportes');
    if (!tabla) {
        alert('No hay datos para exportar');
        return;
    }
    
    let csv = '';
    const filas = tabla.querySelectorAll('tr');
    
    filas.forEach(fila => {
        const celdas = fila.querySelectorAll('td, th');
        const filaData = Array.from(celdas).map(celda => {
            return '"' + celda.textContent.trim().replace(/"/g, '""') + '"';
        });
        csv += filaData.join(',') + '\n';
    });
    
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `reporte-${tipo}-${fechaInicio}-${fechaFin}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function verDetalleVenta(id) {
    window.location.href = `ventas.html?venta=${id}`;
}

function verDetalleProducto(id) {
    window.location.href = `productos.html?producto=${id}`;
}

async function verHistorialCliente(id) {
    try {
        const historial = await reportesAPI.historialCliente(id);
        alert(`Historial del Cliente:\n\nTotal Compras: ${historial.totalCompras}\nTotal Gastado: S/ ${historial.totalGastado.toFixed(2)}\nTicket Promedio: S/ ${historial.ticketPromedio.toFixed(2)}`);
    } catch (error) {
        console.error('Error:', error);
        alert('Error al cargar historial del cliente');
    }
}

function mostrarError(mensaje) {
    // Crear notificación de error
    const errorDiv = document.createElement('div');
    errorDiv.style.cssText = 'position: fixed; top: 20px; right: 20px; background: #fee2e2; color: #991b1b; padding: 1rem 1.5rem; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); z-index: 10000;';
    errorDiv.textContent = mensaje;
    document.body.appendChild(errorDiv);
    
    setTimeout(() => {
        errorDiv.remove();
    }, 5000);
}
