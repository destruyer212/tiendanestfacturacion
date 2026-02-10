// Gestión de Proveedores
let proveedoresData = [];
let proveedoresFiltrados = [];
let proveedorEditando = null;

document.addEventListener('DOMContentLoaded', () => {
    cargarProveedores();
});

async function cargarProveedores() {
    try {
        // Aquí iría la llamada a la API
        proveedoresData = [];
        proveedoresFiltrados = [...proveedoresData];
        mostrarProveedores(proveedoresFiltrados);
        actualizarResumen();
    } catch (error) {
        console.error('Error al cargar proveedores:', error);
        mostrarError('Error al cargar proveedores');
    }
}

function mostrarProveedores(proveedores) {
    const tbody = document.getElementById('tablaProveedores');
    
    if (proveedores.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" style="text-align: center; padding: 3rem; color: var(--text-light);">
                    No se encontraron proveedores
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = proveedores.map(proveedor => {
        const estado = proveedor.activo 
            ? '<span class="badge badge-success">Activo</span>'
            : '<span class="badge badge-danger">Inactivo</span>';
        
        // Botón dinámico según el estado
        const botonEstado = proveedor.activo
            ? `<button class="btn btn-icon btn-danger" onclick="toggleEstadoProveedor(${proveedor.id})" title="Inactivar">🗑️</button>`
            : `<button class="btn btn-icon btn-success" onclick="toggleEstadoProveedor(${proveedor.id})" title="Activar">✅</button>`;
        
        return `
            <tr>
                <td><strong>${proveedor.ruc || proveedor.dni || '-'}</strong></td>
                <td>${proveedor.nombre || '-'}</td>
                <td>${proveedor.contacto || '-'}</td>
                <td>${proveedor.telefono || '-'}</td>
                <td>${proveedor.email || '-'}</td>
                <td><small style="color: var(--text-light);">${proveedor.direccion || '-'}</small></td>
                <td>${estado}</td>
                <td>
                    <div style="display: flex; gap: 0.5rem;">
                        <button class="btn btn-icon btn-primary" onclick="editarProveedor(${proveedor.id})" title="Editar">✏️</button>
                        ${botonEstado}
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

function actualizarResumen() {
    const activos = proveedoresData.filter(p => p.activo).length;
    document.getElementById('totalProveedores').textContent = proveedoresData.length;
    document.getElementById('proveedoresActivos').textContent = activos;
    document.getElementById('comprasMes').textContent = '0';
    document.getElementById('montoCompras').textContent = 'S/ 0.00';
}

function filtrarProveedores() {
    const busqueda = document.getElementById('buscarProveedor').value.toLowerCase();
    const estado = document.getElementById('filtroEstado').value;
    
    proveedoresFiltrados = proveedoresData.filter(proveedor => {
        const coincideBusqueda = !busqueda || 
            (proveedor.nombre && proveedor.nombre.toLowerCase().includes(busqueda)) ||
            (proveedor.ruc && proveedor.ruc.includes(busqueda)) ||
            (proveedor.telefono && proveedor.telefono.includes(busqueda)) ||
            (proveedor.email && proveedor.email.toLowerCase().includes(busqueda));
        
        const coincideEstado = !estado || 
            (estado === 'activo' && proveedor.activo) ||
            (estado === 'inactivo' && !proveedor.activo);
        
        return coincideBusqueda && coincideEstado;
    });
    
    mostrarProveedores(proveedoresFiltrados);
}

function abrirModalNuevoProveedor() {
    proveedorEditando = null;
    document.getElementById('tituloModalProveedor').textContent = 'Nuevo Proveedor';
    document.getElementById('formProveedor').reset();
    document.getElementById('proveedorId').value = '';
    document.getElementById('estadoProveedor').value = 'activo';
    document.getElementById('modalProveedor').style.display = 'block';
}

function editarProveedor(id) {
    const proveedor = proveedoresData.find(p => p.id === id);
    if (!proveedor) return;
    
    proveedorEditando = proveedor;
    document.getElementById('tituloModalProveedor').textContent = 'Editar Proveedor';
    document.getElementById('proveedorId').value = proveedor.id;
    document.getElementById('rucProveedor').value = proveedor.ruc || proveedor.dni || '';
    document.getElementById('nombreProveedor').value = proveedor.nombre || '';
    document.getElementById('contactoProveedor').value = proveedor.contacto || '';
    document.getElementById('telefonoProveedor').value = proveedor.telefono || '';
    document.getElementById('emailProveedor').value = proveedor.email || '';
    document.getElementById('direccionProveedor').value = proveedor.direccion || '';
    document.getElementById('estadoProveedor').value = proveedor.activo ? 'activo' : 'inactivo';
    document.getElementById('modalProveedor').style.display = 'block';
}

function cerrarModalProveedor() {
    document.getElementById('modalProveedor').style.display = 'none';
    proveedorEditando = null;
}

async function guardarProveedor(event) {
    event.preventDefault();
    
    const datos = {
        ruc: document.getElementById('rucProveedor').value,
        nombre: document.getElementById('nombreProveedor').value,
        contacto: document.getElementById('contactoProveedor').value,
        telefono: document.getElementById('telefonoProveedor').value,
        email: document.getElementById('emailProveedor').value,
        direccion: document.getElementById('direccionProveedor').value,
        activo: document.getElementById('estadoProveedor').value === 'activo'
    };
    
    try {
        // Aquí iría la llamada a la API
        alert('Funcionalidad en desarrollo');
        cerrarModalProveedor();
        cargarProveedores();
    } catch (error) {
        console.error('Error al guardar proveedor:', error);
        alert('Error al guardar proveedor');
    }
}

async function eliminarProveedor(id) {
    // Esta función se mantiene por compatibilidad, pero ahora usamos toggleEstadoProveedor
    await toggleEstadoProveedor(id);
}

async function toggleEstadoProveedor(id) {
    try {
        // Obtener el proveedor para saber su estado actual
        const proveedor = proveedoresData.find(p => p.id === id);
        if (!proveedor) {
            mostrarError('Proveedor no encontrado');
            return;
        }
        
        const accion = proveedor.activo ? 'inactivar' : 'activar';
        
        // Mostrar modal de confirmación personalizado
        const confirmado = await mostrarModalConfirmacion({
            icono: proveedor.activo ? '🗑️' : '✅',
            titulo: proveedor.activo ? 'Inactivar Proveedor' : 'Activar Proveedor',
            mensaje: `¿Está seguro de ${accion} el proveedor <strong>"${proveedor.nombre}"</strong>?`,
            textoConfirmar: proveedor.activo ? 'Inactivar' : 'Activar',
            textoCancelar: 'Cancelar',
            tipoConfirmar: proveedor.activo ? 'danger' : 'primary'
        });
        
        if (!confirmado) return;
        
        // Usar update para cambiar el estado (ya que no hay toggleActivo en proveedores)
        // Aquí iría la llamada a la API
        proveedor.activo = !proveedor.activo;
        mostrarToast(`✅ Proveedor ${accion === 'inactivar' ? 'inactivado' : 'activado'} exitosamente`, 'success');
        cargarProveedores();
    } catch (error) {
        console.error('Error al cambiar estado del proveedor:', error);
        mostrarError('Error al cambiar estado del proveedor');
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

function mostrarError(mensaje) {
    console.error(mensaje);
    alert(mensaje);
}
