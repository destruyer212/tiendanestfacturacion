let productosData = [];
let categoriasData = [];
let productosFiltrados = [];
let productoEditando = null;

document.addEventListener('DOMContentLoaded', () => {
    cargarProductos();
    cargarCategorias();
});

async function cargarProductos() {
    try {
        productosData = await productosAPI.getAll();
        productosFiltrados = [...productosData];
        mostrarProductos(productosFiltrados);
    } catch (error) {
        console.error('Error al cargar productos:', error);
        mostrarError('Error al cargar productos');
    }
}

async function cargarCategorias() {
    try {
        categoriasData = await categoriasAPI.getAll();
        const selectFiltro = document.getElementById('filtroCategoria');
        const selectForm = document.getElementById('categoriaProducto');
        
        categoriasData.forEach(categoria => {
            // Para filtro
            const optionFiltro = document.createElement('option');
            optionFiltro.value = categoria.id;
            optionFiltro.textContent = categoria.nombre;
            selectFiltro.appendChild(optionFiltro);
            
            // Para formulario
            const optionForm = document.createElement('option');
            optionForm.value = categoria.id;
            optionForm.textContent = categoria.nombre;
            selectForm.appendChild(optionForm);
        });
    } catch (error) {
        console.error('Error al cargar categorías:', error);
    }
}

function mostrarProductos(productos) {
    const tbody = document.getElementById('tbodyProductos');
    const contador = document.getElementById('contadorProductos');
    
    contador.textContent = `${productos.length} producto${productos.length !== 1 ? 's' : ''}`;
    
    if (productos.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="loading" style="padding: 3rem; color: var(--text-light);">No se encontraron productos</td></tr>';
        return;
    }

    tbody.innerHTML = productos.map(producto => {
        const estado = producto.activo 
            ? '<span class="badge badge-success">Activo</span>'
            : '<span class="badge badge-danger">Inactivo</span>';
        
        // Botón dinámico según el estado
        const botonEstado = producto.activo
            ? `<button class="btn btn-icon btn-danger" onclick="toggleEstadoProducto(${producto.id})" title="Inactivar">🗑️</button>`
            : `<button class="btn btn-icon btn-success" onclick="toggleEstadoProducto(${producto.id})" title="Activar">✅</button>`;
        
        return `
            <tr>
                <td>
                    <div style="display: flex; flex-direction: column; gap: 0.25rem;">
                        <code style="background: linear-gradient(135deg, #f1f5f9, #e2e8f0); padding: 0.375rem 0.75rem; border-radius: 6px; font-weight: 600; color: var(--primary-color);">
                            ${producto.codigo || 'N/A'}
                        </code>
                        ${producto.codigoBarras ? `
                            <small style="color: var(--text-light); font-size: 0.75rem; padding-left: 0.25rem;">
                                📊 ${producto.codigoBarras}
                            </small>
                        ` : ''}
                    </div>
                </td>
                <td>
                    <strong>${producto.nombre}</strong>
                    ${producto.descripcion ? `<br><small style="color: var(--text-light);">${producto.descripcion.substring(0, 40)}...</small>` : ''}
                </td>
                <td><span class="badge badge-info">${producto.categoria ? producto.categoria.nombre : 'Sin categoría'}</span></td>
                <td><strong style="color: var(--primary-color);">S/ ${parseFloat(producto.precio).toFixed(2)}</strong></td>
                <td><strong style="color: ${producto.stock === 0 ? 'var(--danger-color)' : 'var(--success-color)'};">${producto.stock}</strong></td>
                <td>${estado}</td>
                <td>
                    <div style="display: flex; gap: 0.5rem;">
                        <button class="btn btn-icon btn-primary" onclick="editarProducto(${producto.id})" title="Editar">✏️</button>
                        ${botonEstado}
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

function filtrarProductos() {
    const busqueda = document.getElementById('buscarProducto').value.toLowerCase();
    const categoriaId = document.getElementById('filtroCategoria').value;
    const estado = document.getElementById('filtroEstado').value;
    
    productosFiltrados = [...productosData];
    
    if (busqueda) {
        productosFiltrados = productosFiltrados.filter(p => 
            p.nombre.toLowerCase().includes(busqueda) ||
            (p.codigo && p.codigo.toLowerCase().includes(busqueda)) ||
            (p.codigoBarras && p.codigoBarras.toLowerCase().includes(busqueda))
        );
    }
    
    if (categoriaId) {
        productosFiltrados = productosFiltrados.filter(p => p.categoriaId === parseInt(categoriaId));
    }
    
    if (estado) {
        productosFiltrados = productosFiltrados.filter(p => 
            estado === 'activo' ? p.activo : !p.activo
        );
    }
    
    mostrarProductos(productosFiltrados);
}

function abrirModalNuevoProducto() {
    productoEditando = null;
    document.getElementById('modalTitulo').textContent = '➕ Nuevo Producto';
    document.getElementById('formProducto').reset();
    document.getElementById('modalProducto').classList.add('active');
}

async function editarProducto(id) {
    try {
        productoEditando = id;
        const producto = await productosAPI.getById(id);
        
        document.getElementById('modalTitulo').textContent = '✏️ Editar Producto';
        document.getElementById('nombreProducto').value = producto.nombre;
        document.getElementById('codigoProducto').value = producto.codigo || '';
        document.getElementById('codigoBarrasProducto').value = producto.codigoBarras || '';
        document.getElementById('precioProducto').value = producto.precio;
        document.getElementById('stockProducto').value = producto.stock;
        document.getElementById('descripcionProducto').value = producto.descripcion || '';
        document.getElementById('categoriaProducto').value = producto.categoriaId || '';
        
        document.getElementById('modalProducto').classList.add('active');
    } catch (error) {
        mostrarToast('Error al cargar producto', 'error');
    }
}

async function guardarProducto(event) {
    event.preventDefault();
    
    const data = {
        nombre: document.getElementById('nombreProducto').value,
        codigo: document.getElementById('codigoProducto').value || undefined,
        codigoBarras: document.getElementById('codigoBarrasProducto').value || undefined,
        precio: parseFloat(document.getElementById('precioProducto').value),
        stock: parseInt(document.getElementById('stockProducto').value),
        descripcion: document.getElementById('descripcionProducto').value || undefined,
        categoriaId: parseInt(document.getElementById('categoriaProducto').value),
    };
    
    try {
        if (productoEditando) {
            await productosAPI.update(productoEditando, data);
            mostrarToast('✅ Producto actualizado exitosamente', 'success');
        } else {
            await productosAPI.create(data);
            mostrarToast('✅ Producto creado exitosamente', 'success');
        }
        
        cerrarModal();
        cargarProductos();
    } catch (error) {
        mostrarToast('❌ Error: ' + error.message, 'error');
    }
}

async function eliminarProducto(id) {
    // Esta función se mantiene por compatibilidad, pero ahora usamos toggleEstadoProducto
    await toggleEstadoProducto(id);
}

async function toggleEstadoProducto(id) {
    try {
        // Obtener el producto para saber su estado actual
        const producto = await productosAPI.getById(id);
        const accion = producto.activo ? 'inactivar' : 'activar';
        
        // Mostrar modal de confirmación personalizado
        const confirmado = await mostrarModalConfirmacion({
            icono: producto.activo ? '🗑️' : '✅',
            titulo: producto.activo ? 'Inactivar Producto' : 'Activar Producto',
            mensaje: `¿Está seguro de ${accion} el producto <strong>"${producto.nombre}"</strong>?`,
            textoConfirmar: producto.activo ? 'Inactivar' : 'Activar',
            textoCancelar: 'Cancelar',
            tipoConfirmar: producto.activo ? 'danger' : 'primary'
        });
        
        if (!confirmado) return;
        
        await productosAPI.toggleActivo(id);
        mostrarToast(`✅ Producto ${accion === 'inactivar' ? 'inactivado' : 'activado'} exitosamente`, 'success');
        // Recargar productos incluyendo inactivos para que el filtro funcione
        await cargarProductos();
    } catch (error) {
        mostrarToast('❌ Error: ' + error.message, 'error');
    }
}

// Función para mostrar modal de confirmación (reutilizable)
function mostrarModalConfirmacion(opciones) {
    return new Promise((resolve) => {
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';
        
        const icono = opciones.icono || '⚠️';
        const titulo = opciones.titulo || 'Confirmar acción';
        const mensaje = opciones.mensaje || '¿Está seguro de realizar esta acción?';
        const textoConfirmar = opciones.textoConfirmar || 'Confirmar';
        const textoCancelar = opciones.textoCancelar || 'Cancelar';
        const tipoConfirmar = opciones.tipoConfirmar || 'danger';
        
        overlay.innerHTML = `
            <div class="modal-container">
                <div class="modal-header">
                    <span class="modal-icon">${icono}</span>
                    <h3 class="modal-title">${titulo}</h3>
                </div>
                <div class="modal-body">
                    ${mensaje}
                </div>
                <div class="modal-footer">
                    <button class="modal-btn modal-btn-cancel" onclick="cerrarModalConfirmacion(false)">
                        ${textoCancelar}
                    </button>
                    <button class="modal-btn modal-btn-${tipoConfirmar}" onclick="cerrarModalConfirmacion(true)">
                        ${textoConfirmar}
                    </button>
                </div>
            </div>
        `;
        
        document.body.appendChild(overlay);
        overlay._resolve = resolve;
        
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                cerrarModalConfirmacion(false);
            }
        });
        
        const handleEsc = (e) => {
            if (e.key === 'Escape') {
                cerrarModalConfirmacion(false);
                document.removeEventListener('keydown', handleEsc);
            }
        };
        document.addEventListener('keydown', handleEsc);
    });
}

function cerrarModalConfirmacion(confirmado) {
    const overlay = document.querySelector('.modal-overlay');
    if (overlay) {
        overlay.style.animation = 'fadeIn 0.2s ease-out reverse';
        setTimeout(() => {
            if (overlay._resolve) {
                overlay._resolve(confirmado);
            }
            overlay.remove();
        }, 200);
    }
}

function cerrarModal() {
    document.getElementById('modalProducto').classList.remove('active');
    productoEditando = null;
    document.getElementById('formProducto').reset();
}

document.addEventListener('click', (e) => {
    const modal = document.getElementById('modalProducto');
    if (e.target === modal) {
        cerrarModal();
    }
});

function mostrarError(mensaje) {
    const tbody = document.getElementById('tbodyProductos');
    tbody.innerHTML = `<tr><td colspan="7" class="loading" style="color: var(--danger-color); padding: 3rem;">${mensaje}</td></tr>`;
}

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
