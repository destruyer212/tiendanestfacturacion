let movimientosData = [];
let productosData = [];
let movimientosFiltrados = [];

// Cargar kardex al iniciar
document.addEventListener('DOMContentLoaded', () => {
    cargarKardex();
    cargarProductos();
    establecerFechasPorDefecto();
});

// Establecer fechas por defecto (último mes)
function establecerFechasPorDefecto() {
    const hoy = new Date();
    const haceUnMes = new Date();
    haceUnMes.setMonth(haceUnMes.getMonth() - 1);
    
    document.getElementById('fechaInicio').value = haceUnMes.toISOString().split('T')[0];
    document.getElementById('fechaFin').value = hoy.toISOString().split('T')[0];
}

// Cargar kardex
async function cargarKardex() {
    try {
        mostrarLoadingKardex(true);
        const productoId = document.getElementById('filtroProducto').value;
        const fechaInicio = document.getElementById('fechaInicio').value;
        const fechaFin = document.getElementById('fechaFin').value;
        
        // Intentar obtener resumen si está disponible
        const params = {};
        if (productoId) params.productoId = productoId;
        if (fechaInicio) params.fechaInicio = fechaInicio;
        if (fechaFin) params.fechaFin = fechaFin;
        params.resumen = 'true';
        
        const resumenData = await kardexAPI.getAll(params);
        
        if (resumenData.resumen) {
            mostrarResumenKardex(resumenData.resumen);
            movimientosData = resumenData.movimientos || [];
        } else {
            // Fallback a método anterior
            let data;
            if (productoId) {
                data = await kardexAPI.getByProducto(productoId);
            } else if (fechaInicio && fechaFin) {
                data = await kardexAPI.getByFechaRange(fechaInicio, fechaFin);
            } else {
                data = await kardexAPI.getAll();
            }
            movimientosData = Array.isArray(data) ? data : [];
        }
        
        movimientosFiltrados = [...movimientosData];
        mostrarMovimientos(movimientosFiltrados);
        mostrarLoadingKardex(false);
    } catch (error) {
        console.error('Error al cargar kardex:', error);
        mostrarError('Error al cargar el kardex. Por favor, intente nuevamente.');
        mostrarLoadingKardex(false);
    }
}

// Mostrar loading
function mostrarLoadingKardex(mostrar) {
    const tbody = document.getElementById('tbodyKardex');
    if (mostrar) {
        tbody.innerHTML = `
            <tr>
                <td colspan="9" class="loading">
                    <div class="spinner"></div>
                    <p>Cargando kardex...</p>
                </td>
            </tr>
        `;
    }
}

// Mostrar resumen del kardex
function mostrarResumenKardex(resumen) {
    let resumenSection = document.getElementById('resumenKardex');
    if (!resumenSection) return;
    
    resumenSection.style.display = 'grid';
    resumenSection.innerHTML = `
        <div class="resumen-card info">
            <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 1rem;">
                <h3>Total Movimientos</h3>
                <span style="font-size: 2rem;">📊</span>
            </div>
            <p class="resumen-valor">${resumen.totalMovimientos || 0}</p>
            <p style="color: var(--text-light); font-size: 0.85rem; margin-top: 0.5rem;">Registros totales</p>
        </div>
        <div class="resumen-card success">
            <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 1rem;">
                <h3>Total Entradas</h3>
                <span style="font-size: 2rem;">📥</span>
            </div>
            <p class="resumen-valor">${resumen.totalEntradas || 0}</p>
            <p style="color: var(--text-light); font-size: 0.85rem; margin-top: 0.5rem;">Unidades ingresadas</p>
        </div>
        <div class="resumen-card danger">
            <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 1rem;">
                <h3>Total Salidas</h3>
                <span style="font-size: 2rem;">📤</span>
            </div>
            <p class="resumen-valor">${resumen.totalSalidas || 0}</p>
            <p style="color: var(--text-light); font-size: 0.85rem; margin-top: 0.5rem;">Unidades salidas</p>
        </div>
        <div class="resumen-card">
            <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 1rem;">
                <h3>Valor Entradas</h3>
                <span style="font-size: 2rem;">💰</span>
            </div>
            <p class="resumen-valor" style="font-size: 2rem;">S/ ${parseFloat(resumen.valorTotalEntradas || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}</p>
            <p style="color: var(--text-light); font-size: 0.85rem; margin-top: 0.5rem;">Valor total ingresado</p>
        </div>
        <div class="resumen-card">
            <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 1rem;">
                <h3>Valor Salidas</h3>
                <span style="font-size: 2rem;">💸</span>
            </div>
            <p class="resumen-valor" style="font-size: 2rem;">S/ ${parseFloat(resumen.valorTotalSalidas || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}</p>
            <p style="color: var(--text-light); font-size: 0.85rem; margin-top: 0.5rem;">Valor total salido</p>
        </div>
    `;
}

// Cargar productos para el formulario y filtro
async function cargarProductos() {
    try {
        productosData = await productosAPI.getAll();
        const selectFiltro = document.getElementById('filtroProducto');
        const selectForm = document.getElementById('productoId');
        
        productosData.forEach(producto => {
            // Para el filtro
            const optionFiltro = document.createElement('option');
            optionFiltro.value = producto.id;
            optionFiltro.textContent = `${producto.codigo || ''} - ${producto.nombre}`;
            selectFiltro.appendChild(optionFiltro);
            
            // Para el formulario
            const optionForm = document.createElement('option');
            optionForm.value = producto.id;
            optionForm.textContent = `${producto.codigo || ''} - ${producto.nombre} (Stock: ${producto.stock})`;
            selectForm.appendChild(optionForm);
        });
    } catch (error) {
        console.error('Error al cargar productos:', error);
    }
}

// Actualizar placeholder según tipo de movimiento
function actualizarPlaceholderCantidad() {
    const tipo = document.getElementById('tipoMovimiento').value;
    const cantidadInput = document.getElementById('cantidad');
    const productoId = document.getElementById('productoId').value;
    
    if (tipo === 'AJUSTE' && productoId) {
        const producto = productosData.find(p => p.id === parseInt(productoId));
        if (producto) {
            cantidadInput.placeholder = `Stock actual: ${producto.stock}`;
        }
    } else {
        cantidadInput.placeholder = 'Ingrese cantidad';
    }
}

// Mostrar movimientos en la tabla
function mostrarMovimientos(movimientos) {
    const tbody = document.getElementById('tbodyKardex');
    const contador = document.getElementById('contadorMovimientos');
    const filtroTipo = document.getElementById('filtroTipo').value;
    
    // Filtrar por tipo si está seleccionado
    let movimientosMostrar = movimientos;
    if (filtroTipo) {
        movimientosMostrar = movimientos.filter(m => m.tipo === filtroTipo);
    }
    
    contador.textContent = `${movimientosMostrar.length} movimiento${movimientosMostrar.length !== 1 ? 's' : ''}`;
    
    if (movimientosMostrar.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" class="loading" style="padding: 3rem; color: var(--text-light);">No se encontraron movimientos</td></tr>';
        return;
    }

    tbody.innerHTML = movimientosMostrar.map(movimiento => {
        const fecha = new Date(movimiento.fecha);
        const fechaFormateada = fecha.toLocaleDateString('es-PE', { 
            year: 'numeric', 
            month: '2-digit', 
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
        const tipoBadge = getTipoBadge(movimiento.tipo);
        const precio = movimiento.precioUnitario 
            ? `S/ ${parseFloat(movimiento.precioUnitario).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`
            : '-';
        
        return `
            <tr>
                <td><small style="color: var(--text-light);">${fechaFormateada}</small></td>
                <td>
                    <strong>${movimiento.producto ? movimiento.producto.nombre : '-'}</strong>
                    ${movimiento.producto?.codigo ? `<br><code style="background: #f1f5f9; padding: 0.15rem 0.4rem; border-radius: 3px; font-size: 0.75rem;">${movimiento.producto.codigo}</code>` : ''}
                </td>
                <td>${tipoBadge}</td>
                <td><strong style="font-size: 1.1rem;">${movimiento.cantidad}</strong></td>
                <td><span style="color: var(--text-light);">${movimiento.stockAnterior}</span></td>
                <td><strong style="color: var(--primary-color); font-size: 1.2rem;">${movimiento.stockNuevo}</strong></td>
                <td>${precio}</td>
                <td><small style="color: var(--text-light);">${movimiento.motivo || '-'}</small></td>
                <td><code style="background: #f1f5f9; padding: 0.25rem 0.5rem; border-radius: 4px; font-size: 0.85rem;">${movimiento.referencia || '-'}</code></td>
            </tr>
        `;
    }).join('');
}

// Obtener badge según tipo de movimiento
function getTipoBadge(tipo) {
    switch(tipo) {
        case 'ENTRADA':
            return '<span class="badge badge-success">📥 Entrada</span>';
        case 'SALIDA':
            return '<span class="badge badge-danger">📤 Salida</span>';
        case 'AJUSTE':
            return '<span class="badge badge-info">⚙️ Ajuste</span>';
        default:
            return tipo;
    }
}

// Filtrar kardex
function filtrarKardex() {
    cargarKardex();
}

// Limpiar filtros
function limpiarFiltrosKardex() {
    document.getElementById('filtroProducto').value = '';
    document.getElementById('filtroTipo').value = '';
    establecerFechasPorDefecto();
    cargarKardex();
}

// Crear nuevo movimiento
async function crearMovimiento(event) {
    event.preventDefault();
    
    const formData = {
        productoId: parseInt(document.getElementById('productoId').value),
        tipo: document.getElementById('tipoMovimiento').value,
        cantidad: parseInt(document.getElementById('cantidad').value),
        precioUnitario: document.getElementById('precioUnitario').value 
            ? parseFloat(document.getElementById('precioUnitario').value) 
            : undefined,
        motivo: document.getElementById('motivo').value || undefined,
        referencia: document.getElementById('referencia').value || undefined,
    };
    
    try {
        await kardexAPI.create(formData);
        mostrarToast('✅ Movimiento registrado exitosamente', 'success');
        document.getElementById('formMovimiento').reset();
        cargarKardex();
        cargarProductos(); // Actualizar stock en el select
    } catch (error) {
        console.error('Error al crear movimiento:', error);
        mostrarToast('❌ Error: ' + error.message, 'error');
    }
}

// Exportar kardex
function exportarKardex() {
    const csv = convertirKardexACSV(movimientosFiltrados);
    descargarCSV(csv, `kardex_${new Date().toISOString().split('T')[0]}.csv`);
    mostrarToast('Kardex exportado exitosamente', 'success');
}

// Convertir kardex a CSV
function convertirKardexACSV(data) {
    const headers = ['Fecha', 'Producto', 'Código', 'Tipo', 'Cantidad', 'Stock Anterior', 'Stock Nuevo', 'Precio Unitario', 'Motivo', 'Referencia'];
    const rows = data.map(m => [
        new Date(m.fecha).toLocaleString('es-PE'),
        m.producto ? m.producto.nombre : '',
        m.producto ? (m.producto.codigo || '') : '',
        m.tipo,
        m.cantidad,
        m.stockAnterior,
        m.stockNuevo,
        m.precioUnitario || '',
        m.motivo || '',
        m.referencia || ''
    ]);
    
    return [headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
}

// Descargar CSV
function descargarCSV(csv, filename) {
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
}

// Mostrar error
function mostrarError(mensaje) {
    const tbody = document.getElementById('tbodyKardex');
    tbody.innerHTML = `<tr><td colspan="9" class="loading" style="color: var(--danger-color); padding: 3rem;">${mensaje}</td></tr>`;
}

// Mostrar toast
function mostrarToast(mensaje, tipo = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${tipo}`;
    toast.textContent = mensaje;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideInRight 0.3s reverse';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}
