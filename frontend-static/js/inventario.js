let productosData = [];
let categoriasData = [];
let productosFiltrados = [];

// Cargar inventario al iniciar
document.addEventListener('DOMContentLoaded', () => {
    cargarInventario();
    cargarCategorias();
});

// Cargar inventario completo
async function cargarInventario() {
    try {
        mostrarLoading(true);
        const data = await inventarioAPI.getCompleto();
        productosData = data.productos || [];
        productosFiltrados = [...productosData];
        
        mostrarResumen(data.resumen);
        mostrarProductos(productosFiltrados);
        mostrarLoading(false);
    } catch (error) {
        console.error('Error al cargar inventario:', error);
        mostrarError('Error al cargar el inventario. Por favor, intente nuevamente.');
        mostrarLoading(false);
    }
}

// Mostrar/ocultar loading
function mostrarLoading(mostrar) {
    const tbody = document.getElementById('tbodyInventario');
    if (mostrar) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" class="loading">
                    <div class="spinner"></div>
                    <p>Cargando inventario...</p>
                </td>
            </tr>
        `;
    }
}

// Cargar categorías para el filtro
async function cargarCategorias() {
    try {
        categoriasData = await categoriasAPI.getAll();
        const select = document.getElementById('filtroCategoria');
        
        categoriasData.forEach(categoria => {
            const option = document.createElement('option');
            option.value = categoria.id;
            option.textContent = categoria.nombre;
            select.appendChild(option);
        });
    } catch (error) {
        console.error('Error al cargar categorías:', error);
    }
}

// Mostrar resumen del inventario
function mostrarResumen(resumen) {
    document.getElementById('totalProductos').textContent = resumen.totalProductos || 0;
    document.getElementById('totalStock').textContent = (resumen.totalStock || 0).toLocaleString('es-PE');
    document.getElementById('valorTotal').textContent = `S/ ${parseFloat(resumen.valorTotal || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`;
    document.getElementById('bajoStock').textContent = resumen.productosBajoStock || 0;
    document.getElementById('sinStock').textContent = resumen.productosSinStock || 0;
}

// Mostrar productos en la tabla
function mostrarProductos(productos) {
    const tbody = document.getElementById('tbodyInventario');
    const contador = document.getElementById('contadorProductos');
    
    contador.textContent = `${productos.length} producto${productos.length !== 1 ? 's' : ''}`;
    
    if (productos.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="loading" style="padding: 3rem; color: var(--text-light);">No se encontraron productos</td></tr>';
        return;
    }

    tbody.innerHTML = productos.map(producto => {
        const estado = getEstadoStock(producto.stock);
        const valorTotal = (producto.stock * parseFloat(producto.precio)).toFixed(2);
        const codigoBarras = producto.codigoBarras ? `<br><small style="color: var(--text-light); font-size: 0.75rem;">📊 ${producto.codigoBarras}</small>` : '';
        
        return `
            <tr>
                <td>
                    <code style="background: linear-gradient(135deg, #f1f5f9, #e2e8f0); padding: 0.375rem 0.75rem; border-radius: 6px; font-weight: 600; color: var(--primary-color);">
                        ${producto.codigo || 'N/A'}
                    </code>
                    ${codigoBarras}
                </td>
                <td>
                    <strong style="font-size: 1.05rem;">${producto.nombre}</strong>
                    ${producto.descripcion ? `<br><small style="color: var(--text-light); font-size: 0.85rem;">${producto.descripcion.substring(0, 50)}${producto.descripcion.length > 50 ? '...' : ''}</small>` : ''}
                </td>
                <td>
                    <span class="badge badge-info">${producto.categoria ? producto.categoria.nombre : 'Sin categoría'}</span>
                </td>
                <td>
                    <strong style="color: var(--primary-color); font-size: 1.1rem;">
                        S/ ${parseFloat(producto.precio).toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                    </strong>
                </td>
                <td>
                    <strong style="font-size: 1.2rem; color: ${producto.stock === 0 ? 'var(--danger-color)' : producto.stock < 10 ? 'var(--warning-color)' : 'var(--success-color)'};">
                        ${producto.stock}
                    </strong>
                </td>
                <td>
                    <strong style="color: var(--primary-color); font-size: 1.1rem;">
                        S/ ${parseFloat(valorTotal).toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                    </strong>
                </td>
                <td>${estado}</td>
                <td>
                    <div style="display: flex; gap: 0.5rem;">
                        <button class="btn btn-icon btn-secondary" onclick="verDetalle(${producto.id})" title="Ver detalles">
                            👁️
                        </button>
                        <button class="btn btn-icon btn-primary" onclick="editarProducto(${producto.id})" title="Editar">
                            ✏️
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

// Obtener estado del stock
function getEstadoStock(stock) {
    if (stock === 0) {
        return '<span class="badge badge-danger">Sin Stock</span>';
    } else if (stock < 10) {
        return '<span class="badge badge-warning">Bajo Stock</span>';
    } else if (stock >= 50) {
        return '<span class="badge badge-success">Stock Alto</span>';
    } else {
        return '<span class="badge badge-info">Disponible</span>';
    }
}

// Filtrar productos
function filtrarProductos() {
    const busqueda = document.getElementById('buscarProducto').value.toLowerCase();
    const categoriaId = document.getElementById('filtroCategoria').value;
    const filtroStock = document.getElementById('filtroStock').value;
    const ordenarPor = document.getElementById('ordenarPor').value;
    
    productosFiltrados = [...productosData];
    
    // Filtrar por búsqueda
    if (busqueda) {
        productosFiltrados = productosFiltrados.filter(p => 
            p.nombre.toLowerCase().includes(busqueda) ||
            (p.codigo && p.codigo.toLowerCase().includes(busqueda)) ||
            (p.codigoBarras && p.codigoBarras.toLowerCase().includes(busqueda))
        );
    }
    
    // Filtrar por categoría
    if (categoriaId) {
        productosFiltrados = productosFiltrados.filter(p => 
            p.categoriaId === parseInt(categoriaId)
        );
    }
    
    // Filtrar por estado de stock
    if (filtroStock) {
        switch(filtroStock) {
            case 'sin-stock':
                productosFiltrados = productosFiltrados.filter(p => p.stock === 0);
                break;
            case 'bajo-stock':
                productosFiltrados = productosFiltrados.filter(p => p.stock > 0 && p.stock < 10);
                break;
            case 'normal':
                productosFiltrados = productosFiltrados.filter(p => p.stock >= 10 && p.stock < 50);
                break;
            case 'alto':
                productosFiltrados = productosFiltrados.filter(p => p.stock >= 50);
                break;
        }
    }
    
    // Ordenar
    productosFiltrados.sort((a, b) => {
        switch(ordenarPor) {
            case 'nombre':
                return a.nombre.localeCompare(b.nombre);
            case 'stock-asc':
                return a.stock - b.stock;
            case 'stock-desc':
                return b.stock - a.stock;
            case 'precio-asc':
                return parseFloat(a.precio) - parseFloat(b.precio);
            case 'precio-desc':
                return parseFloat(b.precio) - parseFloat(a.precio);
            case 'valor-desc':
                return (b.stock * parseFloat(b.precio)) - (a.stock * parseFloat(a.precio));
            default:
                return 0;
        }
    });
    
    mostrarProductos(productosFiltrados);
}

// Limpiar filtros
function limpiarFiltros() {
    document.getElementById('buscarProducto').value = '';
    document.getElementById('filtroCategoria').value = '';
    document.getElementById('filtroStock').value = '';
    document.getElementById('ordenarPor').value = 'nombre';
    filtrarProductos();
}

// Ver detalle del producto
async function verDetalle(id) {
    try {
        const producto = productosData.find(p => p.id === id) || await productosAPI.getById(id);
        const modal = document.getElementById('modalProducto');
        const content = document.getElementById('modalProductoContent');
        
        const valorTotal = (producto.stock * parseFloat(producto.precio)).toFixed(2);
        
        content.innerHTML = `
            <div style="display: grid; gap: 1.5rem;">
                <div>
                    <h4 style="color: var(--primary-color); margin-bottom: 0.5rem;">${producto.nombre}</h4>
                    <p style="color: var(--text-light);">${producto.descripcion || 'Sin descripción'}</p>
                </div>
                
                <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem;">
                    <div class="stat-card">
                        <div class="stat-label">Código</div>
                        <div class="stat-value" style="font-size: 1.25rem;">${producto.codigo || 'N/A'}</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-label">Código de Barras</div>
                        <div class="stat-value" style="font-size: 1.25rem;">${producto.codigoBarras || 'N/A'}</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-label">Categoría</div>
                        <div class="stat-value" style="font-size: 1.25rem;">${producto.categoria ? producto.categoria.nombre : 'Sin categoría'}</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-label">Precio</div>
                        <div class="stat-value" style="font-size: 1.25rem;">S/ ${parseFloat(producto.precio).toFixed(2)}</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-label">Stock Actual</div>
                        <div class="stat-value" style="font-size: 1.5rem; color: ${producto.stock === 0 ? 'var(--danger-color)' : producto.stock < 10 ? 'var(--warning-color)' : 'var(--success-color)'};">
                            ${producto.stock}
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-label">Valor Total</div>
                        <div class="stat-value" style="font-size: 1.5rem; color: var(--primary-color);">
                            S/ ${parseFloat(valorTotal).toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                        </div>
                    </div>
                </div>
                
                <div style="padding-top: 1rem; border-top: 2px solid var(--border-color);">
                    <button class="btn btn-primary" onclick="editarProducto(${producto.id}); cerrarModal();" style="width: 100%;">
                        ✏️ Editar Producto
                    </button>
                </div>
            </div>
        `;
        
        modal.classList.add('active');
    } catch (error) {
        mostrarToast('Error al cargar detalles del producto', 'error');
    }
}

// Editar producto
function editarProducto(id) {
    mostrarToast('Función de edición próximamente disponible', 'info');
    // Aquí se puede implementar un modal de edición
}

// Cerrar modal
function cerrarModal() {
    document.getElementById('modalProducto').classList.remove('active');
}

// Cerrar modal al hacer clic fuera
document.addEventListener('click', (e) => {
    const modal = document.getElementById('modalProducto');
    if (e.target === modal) {
        cerrarModal();
    }
});

// Exportar inventario
function exportarInventario() {
    const csv = convertirACSV(productosFiltrados);
    descargarCSV(csv, `inventario_${new Date().toISOString().split('T')[0]}.csv`);
    mostrarToast('Inventario exportado exitosamente', 'success');
}

// Convertir a CSV
function convertirACSV(data) {
    const headers = ['Código', 'Código de Barras', 'Producto', 'Categoría', 'Precio', 'Stock', 'Valor Total', 'Estado'];
    const rows = data.map(p => [
        p.codigo || '',
        p.codigoBarras || '',
        p.nombre,
        p.categoria ? p.categoria.nombre : '',
        p.precio,
        p.stock,
        (p.stock * parseFloat(p.precio)).toFixed(2),
        p.stock === 0 ? 'Sin Stock' : p.stock < 10 ? 'Bajo Stock' : 'Disponible'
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
    const tbody = document.getElementById('tbodyInventario');
    tbody.innerHTML = `<tr><td colspan="8" class="loading" style="color: var(--danger-color); padding: 3rem;">${mensaje}</td></tr>`;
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
