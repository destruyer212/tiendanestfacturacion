let clientesData = [];
let clientesFiltrados = [];
let clienteEditando = null;

document.addEventListener('DOMContentLoaded', () => {
    cargarClientes();
});

async function cargarClientes() {
    try {
        clientesData = await clientesAPI.getAll();
        clientesFiltrados = [...clientesData];
        mostrarClientes(clientesFiltrados);
    } catch (error) {
        console.error('Error al cargar clientes:', error);
        mostrarError('Error al cargar clientes');
    }
}

function mostrarClientes(clientes) {
    const tbody = document.getElementById('tbodyClientes');
    const contador = document.getElementById('contadorClientes');
    
    contador.textContent = `${clientes.length} cliente${clientes.length !== 1 ? 's' : ''}`;
    
    if (clientes.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="loading" style="padding: 3rem; color: var(--text-light);">No se encontraron clientes</td></tr>';
        return;
    }

    tbody.innerHTML = clientes.map(cliente => {
        const nombreCompleto = `${cliente.nombre} ${cliente.apellido || ''}`.trim();
        const estado = cliente.activo 
            ? '<span class="badge badge-success">Activo</span>'
            : '<span class="badge badge-danger">Inactivo</span>';
        
        // Botón dinámico según el estado
        const botonEstado = cliente.activo
            ? `<button class="btn btn-icon btn-danger" onclick="toggleEstadoCliente(${cliente.id})" title="Inactivar">🗑️</button>`
            : `<button class="btn btn-icon btn-success" onclick="toggleEstadoCliente(${cliente.id})" title="Activar">✅</button>`;
        
        return `
            <tr>
                <td><strong>${nombreCompleto}</strong></td>
                <td>${cliente.telefono || '-'}</td>
                <td>${cliente.email || '-'}</td>
                <td><small style="color: var(--text-light);">${cliente.direccion || '-'}</small></td>
                <td>${estado}</td>
                <td>
                    <div style="display: flex; gap: 0.5rem;">
                        <button class="btn btn-icon btn-primary" onclick="editarCliente(${cliente.id})" title="Editar">✏️</button>
                        ${botonEstado}
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

function filtrarClientes() {
    const busqueda = document.getElementById('buscarCliente').value.toLowerCase();
    const estado = document.getElementById('filtroEstado').value;
    
    clientesFiltrados = [...clientesData];
    
    if (busqueda) {
        clientesFiltrados = clientesFiltrados.filter(c => 
            c.nombre.toLowerCase().includes(busqueda) ||
            (c.apellido && c.apellido.toLowerCase().includes(busqueda)) ||
            (c.telefono && c.telefono.includes(busqueda)) ||
            (c.email && c.email.toLowerCase().includes(busqueda))
        );
    }
    
    if (estado) {
        clientesFiltrados = clientesFiltrados.filter(c => 
            estado === 'activo' ? c.activo : !c.activo
        );
    }
    
    mostrarClientes(clientesFiltrados);
}

function abrirModalNuevoCliente() {
    clienteEditando = null;
    document.getElementById('modalTituloCliente').textContent = '➕ Nuevo Cliente';
    document.getElementById('formCliente').reset();
    document.getElementById('modalCliente').classList.add('active');
}

async function editarCliente(id) {
    try {
        clienteEditando = id;
        const cliente = await clientesAPI.getById(id);
        
        document.getElementById('modalTituloCliente').textContent = '✏️ Editar Cliente';
        document.getElementById('nombreCliente').value = cliente.nombre;
        document.getElementById('apellidoCliente').value = cliente.apellido || '';
        document.getElementById('telefonoCliente').value = cliente.telefono || '';
        document.getElementById('emailCliente').value = cliente.email || '';
        document.getElementById('direccionCliente').value = cliente.direccion || '';
        
        document.getElementById('modalCliente').classList.add('active');
    } catch (error) {
        mostrarToast('Error al cargar cliente', 'error');
    }
}

async function guardarCliente(event) {
    event.preventDefault();
    
    const data = {
        nombre: document.getElementById('nombreCliente').value,
        apellido: document.getElementById('apellidoCliente').value || undefined,
        telefono: document.getElementById('telefonoCliente').value || undefined,
        email: document.getElementById('emailCliente').value || undefined,
        direccion: document.getElementById('direccionCliente').value || undefined,
    };
    
    try {
        if (clienteEditando) {
            await clientesAPI.update(clienteEditando, data);
            mostrarToast('✅ Cliente actualizado exitosamente', 'success');
        } else {
            await clientesAPI.create(data);
            mostrarToast('✅ Cliente creado exitosamente', 'success');
        }
        
        cerrarModalCliente();
        cargarClientes();
    } catch (error) {
        mostrarToast('❌ Error: ' + error.message, 'error');
    }
}

async function eliminarCliente(id) {
    // Esta función se mantiene por compatibilidad, pero ahora usamos toggleEstadoCliente
    await toggleEstadoCliente(id);
}

async function toggleEstadoCliente(id) {
    try {
        // Obtener el cliente para saber su estado actual
        const cliente = await clientesAPI.getById(id);
        const nombreCompleto = `${cliente.nombre} ${cliente.apellido || ''}`.trim();
        const accion = cliente.activo ? 'inactivar' : 'activar';
        
        // Mostrar modal de confirmación personalizado
        const confirmado = await mostrarModalConfirmacion({
            icono: cliente.activo ? '🗑️' : '✅',
            titulo: cliente.activo ? 'Inactivar Cliente' : 'Activar Cliente',
            mensaje: `¿Está seguro de ${accion} el cliente <strong>"${nombreCompleto}"</strong>?`,
            textoConfirmar: cliente.activo ? 'Inactivar' : 'Activar',
            textoCancelar: 'Cancelar',
            tipoConfirmar: cliente.activo ? 'danger' : 'primary'
        });
        
        if (!confirmado) return;
        
        await clientesAPI.toggleActivo(id);
        mostrarToast(`✅ Cliente ${accion === 'inactivar' ? 'inactivado' : 'activado'} exitosamente`, 'success');
        cargarClientes();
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

function cerrarModalCliente() {
    document.getElementById('modalCliente').classList.remove('active');
    clienteEditando = null;
    document.getElementById('formCliente').reset();
}

document.addEventListener('click', (e) => {
    const modal = document.getElementById('modalCliente');
    if (e.target === modal) {
        cerrarModalCliente();
    }
});

function mostrarError(mensaje) {
    const tbody = document.getElementById('tbodyClientes');
    tbody.innerHTML = `<tr><td colspan="6" class="loading" style="color: var(--danger-color); padding: 3rem;">${mensaje}</td></tr>`;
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
