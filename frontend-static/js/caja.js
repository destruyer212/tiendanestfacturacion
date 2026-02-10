// Gestión de Caja
// Versión: 1.0.1 - Filtros de fecha y validaciones mejoradas
let cajaAbierta = false;
let movimientosCaja = [];
let filtroActual = 'todos'; // 'hoy', 'semana', 'mes', 'personalizado', 'todos'
let fechaInicioFiltro = null;
let fechaFinFiltro = null;

// Utilidades de validación
const validar = {
    existe: (valor) => valor !== null && valor !== undefined,
    esNumero: (valor) => !isNaN(parseFloat(valor)) && isFinite(valor),
    esArray: (valor) => Array.isArray(valor),
    esObjeto: (valor) => typeof valor === 'object' && valor !== null && !Array.isArray(valor),
    esString: (valor) => typeof valor === 'string',
    obtenerNumero: (valor, defecto = 0) => {
        const num = parseFloat(valor);
        return !isNaN(num) && isFinite(num) ? num : defecto;
    },
    obtenerFecha: (valor) => {
        if (!valor) return null;
        const fecha = new Date(valor);
        return fecha instanceof Date && !isNaN(fecha) ? fecha : null;
    },
    sanitizarTexto: (texto) => {
        if (!texto) return '';
        return String(texto)
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#x27;');
    }
};

document.addEventListener('DOMContentLoaded', () => {
    try {
        verificarEstadoCaja();
        // Cargar movimientos sin filtro inicialmente (todos)
        filtroActual = 'todos';
        cargarMovimientos();
        cargarResumenCaja();
    } catch (error) {
        console.error('Error al inicializar caja:', error);
        mostrarToast('Error al inicializar la página', 'error');
    }
});

async function verificarEstadoCaja() {
    try {
        if (!cajaAPI || typeof cajaAPI.getEstado !== 'function') {
            console.warn('API de caja no disponible');
            cajaAbierta = false;
            actualizarBotonesCaja();
            return;
        }
        
        const estado = await cajaAPI.getEstado();
        cajaAbierta = validar.existe(estado) && estado.estado === 'ABIERTA';
        actualizarBotonesCaja();
    } catch (error) {
        console.error('Error al verificar estado de caja:', error);
        cajaAbierta = false;
        actualizarBotonesCaja();
    }
}

function actualizarBotonesCaja() {
    try {
        const btnAbrir = document.getElementById('btnAbrirCaja');
        const btnCerrar = document.getElementById('btnCerrarCaja');
        
        if (!btnAbrir || !btnCerrar) {
            console.warn('Botones de caja no encontrados en el DOM');
            return;
        }
        
        if (cajaAbierta) {
            btnAbrir.style.display = 'none';
            btnCerrar.style.display = 'block';
        } else {
            btnAbrir.style.display = 'block';
            btnCerrar.style.display = 'none';
        }
    } catch (error) {
        console.error('Error al actualizar botones de caja:', error);
    }
}

function abrirCaja() {
    try {
        const modal = document.getElementById('modalCaja');
        const titulo = document.getElementById('tituloModalCaja');
        const btnConfirmar = document.getElementById('btnConfirmarCaja');
        const montoInput = document.getElementById('montoInicialInput');
        const observacionesInput = document.getElementById('observacionesCaja');
        
        if (!modal || !titulo || !btnConfirmar || !montoInput || !observacionesInput) {
            mostrarToast('Error: elementos del modal no encontrados', 'error');
            return;
        }
        
        modal.style.display = 'block';
        titulo.textContent = 'Abrir Caja';
        btnConfirmar.onclick = confirmarAbrirCaja;
        montoInput.value = '';
        observacionesInput.value = '';
    } catch (error) {
        console.error('Error al abrir modal de caja:', error);
        mostrarToast('Error al abrir el modal', 'error');
    }
}

function cerrarCaja() {
    try {
        const modal = document.getElementById('modalCaja');
        const titulo = document.getElementById('tituloModalCaja');
        const btnConfirmar = document.getElementById('btnConfirmarCaja');
        const montoInput = document.getElementById('montoInicialInput');
        const observacionesInput = document.getElementById('observacionesCaja');
        
        if (!modal || !titulo || !btnConfirmar || !montoInput || !observacionesInput) {
            mostrarToast('Error: elementos del modal no encontrados', 'error');
            return;
        }
        
        modal.style.display = 'block';
        titulo.textContent = 'Cerrar Caja';
        btnConfirmar.onclick = confirmarCerrarCaja;
        montoInput.value = '';
        observacionesInput.value = '';
    } catch (error) {
        console.error('Error al abrir modal de cierre:', error);
        mostrarToast('Error al abrir el modal', 'error');
    }
}

function cerrarModalCaja() {
    try {
        const modal = document.getElementById('modalCaja');
        if (modal) {
            modal.style.display = 'none';
        }
    } catch (error) {
        console.error('Error al cerrar modal:', error);
    }
}

async function confirmarAbrirCaja() {
    const monto = parseFloat(document.getElementById('montoInicialInput').value);
    const observaciones = document.getElementById('observacionesCaja').value;
    
    if (!monto || monto < 0) {
        alert('Ingrese un monto inicial válido');
        return;
    }
    
    try {
        // Aquí iría la llamada a la API para abrir caja
        cajaAbierta = true;
        document.getElementById('montoInicial').textContent = `S/ ${monto.toFixed(2)}`;
        actualizarBotonesCaja();
        cerrarModalCaja();
        alert('Caja abierta correctamente');
    } catch (error) {
        console.error('Error al abrir caja:', error);
        alert('Error al abrir caja');
    }
}

async function confirmarCerrarCaja() {
    const observaciones = document.getElementById('observacionesCaja').value;
    
    try {
        // Aquí iría la llamada a la API para cerrar caja
        cajaAbierta = false;
        actualizarBotonesCaja();
        cerrarModalCaja();
        alert('Caja cerrada correctamente');
    } catch (error) {
        console.error('Error al cerrar caja:', error);
        alert('Error al cerrar caja');
    }
}

async function cargarMovimientos() {
    try {
        // Mostrar indicador de carga
        const tbody = document.getElementById('tablaMovimientos');
        if (tbody) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align: center; padding: 3rem;">
                        <div class="spinner" style="margin: 0 auto;"></div>
                        <p style="color: var(--text-light); margin-top: 1rem;">Cargando movimientos...</p>
                    </td>
                </tr>
            `;
        }
        
        if (!cajaAPI || typeof cajaAPI.getMovimientos !== 'function') {
            console.warn('API de caja no disponible');
            movimientosCaja = [];
            mostrarMovimientos();
            mostrarToast('Error: API de caja no disponible', 'error');
            return;
        }
        
        // Calcular fechas según el filtro actual
        let fechaInicio = null;
        let fechaFin = null;
        
        if (filtroActual === 'personalizado' && fechaInicioFiltro && fechaFinFiltro) {
            fechaInicio = fechaInicioFiltro;
            fechaFin = fechaFinFiltro;
        } else if (filtroActual !== 'todos') {
            const fechas = obtenerFechasFiltro(filtroActual);
            fechaInicio = fechas.inicio;
            fechaFin = fechas.fin;
        }
        
        // Formatear fechas para la API (YYYY-MM-DD)
        const fechaInicioStr = fechaInicio ? formatearFechaAPI(fechaInicio) : null;
        const fechaFinStr = fechaFin ? formatearFechaAPI(fechaFin) : null;
        
        console.log('Cargando movimientos con filtro:', { filtroActual, fechaInicioStr, fechaFinStr });
        
        const movimientos = await cajaAPI.getMovimientos(fechaInicioStr, fechaFinStr);
        
        // Validar que sea un array
        if (!validar.esArray(movimientos)) {
            console.warn('Los movimientos no son un array válido. Respuesta recibida:', movimientos);
            movimientosCaja = [];
        } else {
            movimientosCaja = movimientos.filter(m => validar.existe(m) && validar.existe(m.id));
            console.log(`Movimientos cargados: ${movimientosCaja.length} de ${movimientos.length} totales`);
            
            if (movimientosCaja.length === 0 && movimientos.length > 0) {
                console.warn('Algunos movimientos fueron filtrados por falta de datos válidos');
            }
        }
        
        mostrarMovimientos();
        actualizarEstadoFiltros();
        
        // Mostrar mensaje informativo si no hay movimientos (solo la primera vez)
        if (movimientosCaja.length === 0 && filtroActual === 'todos') {
            console.info('No hay movimientos. Verifica que:');
            console.info('1. Haya ventas procesadas');
            console.info('2. La caja esté abierta (aunque los movimientos se crean igual)');
            console.info('3. El backend esté funcionando correctamente');
        }
    } catch (error) {
        console.error('Error al cargar movimientos:', error);
        movimientosCaja = [];
        mostrarMovimientos();
        const mensajeError = error.message || 'Error desconocido';
        mostrarToast('Error al cargar los movimientos: ' + mensajeError, 'error');
        console.error('Detalles del error:', error);
    }
}

function obtenerFechasFiltro(tipo) {
    const ahora = new Date();
    let inicio = new Date();
    let fin = new Date();
    
    switch (tipo) {
        case 'hoy':
            inicio.setHours(0, 0, 0, 0);
            fin.setHours(23, 59, 59, 999);
            break;
        case 'semana':
            // Lunes de esta semana
            const diaSemana = ahora.getDay();
            const diff = ahora.getDate() - diaSemana + (diaSemana === 0 ? -6 : 1); // Ajuste para que lunes sea 1
            inicio = new Date(ahora.setDate(diff));
            inicio.setHours(0, 0, 0, 0);
            fin = new Date();
            fin.setHours(23, 59, 59, 999);
            break;
        case 'mes':
            inicio = new Date(ahora.getFullYear(), ahora.getMonth(), 1);
            inicio.setHours(0, 0, 0, 0);
            fin = new Date(ahora.getFullYear(), ahora.getMonth() + 1, 0);
            fin.setHours(23, 59, 59, 999);
            break;
        default:
            return { inicio: null, fin: null };
    }
    
    return { inicio, fin };
}

function formatearFechaAPI(fecha) {
    if (!fecha || !(fecha instanceof Date)) {
        return null;
    }
    const año = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
    return `${año}-${mes}-${dia}`;
}

function aplicarFiltroFecha(tipo) {
    filtroActual = tipo;
    fechaInicioFiltro = null;
    fechaFinFiltro = null;
    cargarMovimientos();
}

function mostrarFiltroPersonalizado() {
    const filtroDiv = document.getElementById('filtroPersonalizado');
    if (filtroDiv) {
        filtroDiv.style.display = 'block';
        // Establecer fechas por defecto (último mes)
        const fin = new Date();
        const inicio = new Date();
        inicio.setMonth(inicio.getMonth() - 1);
        
        const fechaInicioInput = document.getElementById('fechaInicio');
        const fechaFinInput = document.getElementById('fechaFin');
        
        if (fechaInicioInput && fechaFinInput) {
            fechaInicioInput.value = formatearFechaAPI(inicio);
            fechaFinInput.value = formatearFechaAPI(fin);
        }
    }
}

function ocultarFiltroPersonalizado() {
    const filtroDiv = document.getElementById('filtroPersonalizado');
    if (filtroDiv) {
        filtroDiv.style.display = 'none';
    }
}

function aplicarFiltroPersonalizado() {
    const fechaInicioInput = document.getElementById('fechaInicio');
    const fechaFinInput = document.getElementById('fechaFin');
    
    if (!fechaInicioInput || !fechaFinInput) {
        mostrarToast('Error: campos de fecha no encontrados', 'error');
        return;
    }
    
    const fechaInicioStr = fechaInicioInput.value;
    const fechaFinStr = fechaFinInput.value;
    
    if (!fechaInicioStr || !fechaFinStr) {
        mostrarToast('Por favor, seleccione ambas fechas', 'error');
        return;
    }
    
    fechaInicioFiltro = new Date(fechaInicioStr + 'T00:00:00');
    fechaFinFiltro = new Date(fechaFinStr + 'T23:59:59');
    
    if (fechaInicioFiltro > fechaFinFiltro) {
        mostrarToast('La fecha de inicio debe ser anterior a la fecha de fin', 'error');
        return;
    }
    
    filtroActual = 'personalizado';
    ocultarFiltroPersonalizado();
    cargarMovimientos();
}

function actualizarEstadoFiltros() {
    // Remover clase activa de todos los botones
    const botones = ['btnFiltroHoy', 'btnFiltroSemana', 'btnFiltroMes', 'btnFiltroTodos'];
    botones.forEach(id => {
        const btn = document.getElementById(id);
        if (btn) {
            btn.classList.remove('btn-primary');
            btn.classList.add('btn-secondary');
        }
    });
    
    // Agregar clase activa al botón correspondiente
    let botonActivo = null;
    switch (filtroActual) {
        case 'hoy':
            botonActivo = document.getElementById('btnFiltroHoy');
            break;
        case 'semana':
            botonActivo = document.getElementById('btnFiltroSemana');
            break;
        case 'mes':
            botonActivo = document.getElementById('btnFiltroMes');
            break;
        case 'todos':
            botonActivo = document.getElementById('btnFiltroTodos');
            break;
    }
    
    if (botonActivo) {
        botonActivo.classList.remove('btn-secondary');
        botonActivo.classList.add('btn-primary');
    }
}

function mostrarMovimientos() {
    try {
        const tbody = document.getElementById('tablaMovimientos');
        if (!tbody) {
            console.error('Tabla de movimientos no encontrada en el DOM');
            return;
        }
        
        if (!validar.esArray(movimientosCaja) || movimientosCaja.length === 0) {
            let mensaje = 'No hay movimientos registrados';
            if (filtroActual !== 'todos') {
                mensaje += ` para el período seleccionado`;
            }
            mensaje += '<br><small style="color: var(--text-light);">Los movimientos se crean automáticamente al procesar ventas</small>';
            
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align: center; padding: 3rem; color: var(--text-light);">
                        ${mensaje}
                    </td>
                </tr>
            `;
            return;
        }
        
        tbody.innerHTML = movimientosCaja.map(movimiento => {
            try {
                // Validar movimiento
                if (!validar.existe(movimiento) || !validar.existe(movimiento.id)) {
                    return '';
                }
                
                // Validar y formatear fecha
                const fecha = validar.obtenerFecha(movimiento.fecha);
                const fechaStr = fecha 
                    ? fecha.toLocaleDateString('es-ES', { year: 'numeric', month: '2-digit', day: '2-digit' })
                    : 'Fecha inválida';
                const horaStr = fecha 
                    ? fecha.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
                    : '';
                
                // Validar tipo
                const tipo = validar.existe(movimiento.tipo) ? String(movimiento.tipo) : 'EGRESO';
                const tipoBadge = tipo === 'INGRESO' 
                    ? '<span class="badge badge-success">INGRESO</span>'
                    : '<span class="badge badge-danger">EGRESO</span>';
                
                // Validar concepto
                let concepto = 'Movimiento';
                if (movimiento.origen === 'VENTA' && validar.existe(movimiento.venta)) {
                    const numeroFactura = validar.existe(movimiento.venta.numeroFactura) 
                        ? validar.sanitizarTexto(movimiento.venta.numeroFactura)
                        : '';
                    concepto = `Venta ${numeroFactura}`;
                } else if (validar.existe(movimiento.origen)) {
                    concepto = validar.sanitizarTexto(movimiento.origen);
                }
                
                // Información del cliente
                let clienteInfo = '<span style="color: var(--text-light);">-</span>';
                if (validar.existe(movimiento.venta) && 
                    validar.esObjeto(movimiento.venta) && 
                    validar.existe(movimiento.venta.cliente) &&
                    validar.esObjeto(movimiento.venta.cliente)) {
                    
                    const cliente = movimiento.venta.cliente;
                    const nombreCompleto = validar.existe(cliente.razonSocial) 
                        ? validar.sanitizarTexto(cliente.razonSocial)
                        : validar.existe(cliente.nombre) || validar.existe(cliente.apellido)
                            ? `${validar.sanitizarTexto(cliente.nombre || '')} ${validar.sanitizarTexto(cliente.apellido || '')}`.trim()
                            : 'Cliente General';
                    
                    const documento = validar.existe(cliente.ruc) 
                        ? validar.sanitizarTexto(cliente.ruc)
                        : validar.existe(cliente.dni)
                            ? validar.sanitizarTexto(cliente.dni)
                            : '';
                    
                    clienteInfo = `
                        <div>
                            <div style="font-weight: 600; color: var(--text-color);">${nombreCompleto}</div>
                            ${documento ? `<div style="font-size: 0.85rem; color: var(--text-light);">${documento}</div>` : ''}
                        </div>
                    `;
                }
                
                // Validar monto
                const monto = validar.obtenerNumero(movimiento.monto, 0);
                const montoColor = tipo === 'INGRESO' ? 'var(--success-color)' : 'var(--danger-color)';
                const montoSigno = tipo === 'INGRESO' ? '+' : '-';
                
                // Validar usuario
                const usuarioNombre = validar.existe(movimiento.usuarioNombre) 
                    ? validar.sanitizarTexto(movimiento.usuarioNombre)
                    : 'Sistema';
                
                const movimientoId = validar.existe(movimiento.id) ? movimiento.id : 0;
                
                return `
                    <tr style="cursor: pointer;" onclick="verDetalleMovimiento(${movimientoId})" 
                        onmouseover="this.style.backgroundColor='var(--bg-color)'" 
                        onmouseout="this.style.backgroundColor='transparent'">
                        <td>
                            <div style="font-weight: 600;">${fechaStr}</div>
                            ${horaStr ? `<div style="font-size: 0.85rem; color: var(--text-light);">${horaStr}</div>` : ''}
                        </td>
                        <td>${tipoBadge}</td>
                        <td>${validar.sanitizarTexto(concepto)}</td>
                        <td>${clienteInfo}</td>
                        <td style="font-weight: 700; color: ${montoColor};">
                            ${montoSigno} S/ ${monto.toFixed(2)}
                        </td>
                        <td>${usuarioNombre}</td>
                        <td>
                            <button class="btn btn-icon btn-primary" onclick="event.stopPropagation(); verDetalleMovimiento(${movimientoId})" title="Ver detalle">
                                👁️
                            </button>
                        </td>
                    </tr>
                `;
            } catch (error) {
                console.error('Error al procesar movimiento:', error, movimiento);
                return '';
            }
        }).filter(html => html !== '').join('');
        
        if (tbody.innerHTML === '') {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align: center; padding: 3rem; color: var(--text-light);">
                        Error al cargar los movimientos
                    </td>
                </tr>
            `;
        }
    } catch (error) {
        console.error('Error al mostrar movimientos:', error);
        const tbody = document.getElementById('tablaMovimientos');
        if (tbody) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align: center; padding: 3rem; color: var(--danger-color);">
                        Error al mostrar los movimientos
                    </td>
                </tr>
            `;
        }
    }
}

async function cargarResumenCaja() {
    try {
        // Cargar resumen de caja del día
        document.getElementById('totalVentas').textContent = 'S/ 0.00';
        document.getElementById('totalEgresos').textContent = 'S/ 0.00';
        document.getElementById('saldoEsperado').textContent = 'S/ 0.00';
        document.getElementById('ventasEfectivo').textContent = 'S/ 0.00';
        document.getElementById('ventasTarjeta').textContent = 'S/ 0.00';
        document.getElementById('ventasTransferencia').textContent = 'S/ 0.00';
        document.getElementById('totalCaja').textContent = 'S/ 0.00';
    } catch (error) {
        console.error('Error al cargar resumen:', error);
    }
}

function registrarMovimiento() {
    alert('Funcionalidad en desarrollo');
}

function registrarIngreso() {
    alert('Funcionalidad en desarrollo');
}

function registrarEgreso() {
    alert('Funcionalidad en desarrollo');
}

function verArqueo() {
    alert('Funcionalidad en desarrollo');
}

function imprimirReporte() {
    alert('Funcionalidad en desarrollo');
}

async function verDetalleMovimiento(movimientoId) {
    try {
        // Validar ID
        const id = validar.obtenerNumero(movimientoId, 0);
        if (id === 0) {
            mostrarToast('ID de movimiento inválido', 'error');
            return;
        }
        
        // Buscar movimiento
        if (!validar.esArray(movimientosCaja)) {
            mostrarToast('Error: movimientos no cargados', 'error');
            return;
        }
        
        const movimiento = movimientosCaja.find(m => validar.existe(m) && validar.existe(m.id) && m.id === id);
        if (!movimiento) {
            mostrarToast('Movimiento no encontrado', 'error');
            return;
        }
        
        // Si el movimiento tiene una venta asociada, obtener el detalle completo
        let ventaDetalle = null;
        if (validar.existe(movimiento.ventaId) && validar.esNumero(movimiento.ventaId)) {
            try {
                if (!ventasAPI || typeof ventasAPI.getById !== 'function') {
                    console.warn('API de ventas no disponible');
                } else {
                    ventaDetalle = await ventasAPI.getById(movimiento.ventaId);
                    // Validar que la respuesta sea un objeto válido
                    if (!validar.esObjeto(ventaDetalle)) {
                        ventaDetalle = null;
                    }
                }
            } catch (error) {
                console.error('Error al cargar detalle de venta:', error);
                // Continuar sin el detalle de venta, pero mostrar el movimiento básico
            }
        }
        
        mostrarModalDetalleMovimiento(movimiento, ventaDetalle);
    } catch (error) {
        console.error('Error al cargar detalle:', error);
        mostrarToast('Error al cargar el detalle del movimiento', 'error');
    }
}

function mostrarModalDetalleMovimiento(movimiento, ventaDetalle) {
    try {
        // Validar movimiento
        if (!validar.existe(movimiento) || !validar.esObjeto(movimiento)) {
            mostrarToast('Datos del movimiento inválidos', 'error');
            return;
        }
        
        // Validar y formatear fecha
        const fecha = validar.obtenerFecha(movimiento.fecha);
        if (!fecha) {
            mostrarToast('Fecha del movimiento inválida', 'error');
            return;
        }
        
        const fechaStr = fecha.toLocaleDateString('es-ES', { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    
        // Validar tipo
        const tipo = validar.existe(movimiento.tipo) ? String(movimiento.tipo) : 'EGRESO';
        const tipoBadge = tipo === 'INGRESO' 
            ? '<span class="badge badge-success">INGRESO</span>'
            : '<span class="badge badge-danger">EGRESO</span>';
        
        // Validar monto
        const monto = validar.obtenerNumero(movimiento.monto, 0);
        
        // Información del cliente
        let clienteInfo = '';
        if (validar.existe(ventaDetalle) && 
            validar.esObjeto(ventaDetalle) && 
            validar.existe(ventaDetalle.cliente) &&
            validar.esObjeto(ventaDetalle.cliente)) {
            
            const cliente = ventaDetalle.cliente;
            const nombreCompleto = validar.existe(cliente.razonSocial)
                ? validar.sanitizarTexto(cliente.razonSocial)
                : (validar.existe(cliente.nombre) || validar.existe(cliente.apellido))
                    ? `${validar.sanitizarTexto(cliente.nombre || '')} ${validar.sanitizarTexto(cliente.apellido || '')}`.trim()
                    : 'Cliente General';
            
            const documento = validar.existe(cliente.ruc)
                ? validar.sanitizarTexto(cliente.ruc)
                : validar.existe(cliente.dni)
                    ? validar.sanitizarTexto(cliente.dni)
                    : '';
            
            const direccion = validar.existe(cliente.direccion) ? validar.sanitizarTexto(cliente.direccion) : '';
            const telefono = validar.existe(cliente.telefono) ? validar.sanitizarTexto(cliente.telefono) : '';
            const email = validar.existe(cliente.email) ? validar.sanitizarTexto(cliente.email) : '';
            
            clienteInfo = `
                <div class="modal-detalle-section">
                    <h4 style="margin-bottom: 1rem; color: var(--primary-color);">👤 Datos del Cliente</h4>
                    <div style="background: var(--bg-color); padding: 1.25rem; border-radius: 10px;">
                        <div style="margin-bottom: 0.75rem;">
                            <strong style="color: var(--text-light); font-size: 0.9rem;">Nombre/Razón Social:</strong>
                            <div style="font-size: 1.1rem; font-weight: 600; color: var(--text-color); margin-top: 0.25rem;">${nombreCompleto}</div>
                        </div>
                        ${documento ? `
                            <div style="margin-bottom: 0.75rem;">
                                <strong style="color: var(--text-light); font-size: 0.9rem;">${validar.existe(cliente.ruc) ? 'RUC' : 'DNI'}:</strong>
                                <div style="font-size: 1rem; color: var(--text-color); margin-top: 0.25rem;">${documento}</div>
                            </div>
                        ` : ''}
                        ${direccion ? `
                            <div style="margin-bottom: 0.75rem;">
                                <strong style="color: var(--text-light); font-size: 0.9rem;">Dirección:</strong>
                                <div style="font-size: 0.95rem; color: var(--text-color); margin-top: 0.25rem;">${direccion}</div>
                            </div>
                        ` : ''}
                        ${telefono ? `
                            <div style="margin-bottom: 0.75rem;">
                                <strong style="color: var(--text-light); font-size: 0.9rem;">Teléfono:</strong>
                                <div style="font-size: 0.95rem; color: var(--text-color); margin-top: 0.25rem;">${telefono}</div>
                            </div>
                        ` : ''}
                        ${email ? `
                            <div>
                                <strong style="color: var(--text-light); font-size: 0.9rem;">Email:</strong>
                                <div style="font-size: 0.95rem; color: var(--text-color); margin-top: 0.25rem;">${email}</div>
                            </div>
                        ` : ''}
                    </div>
                </div>
            `;
        } else {
            clienteInfo = `
                <div class="modal-detalle-section">
                    <h4 style="margin-bottom: 1rem; color: var(--text-light);">👤 Cliente</h4>
                    <div style="background: var(--bg-color); padding: 1.25rem; border-radius: 10px; text-align: center; color: var(--text-light);">
                        Cliente General
                    </div>
                </div>
            `;
        }
        
        // Productos vendidos
        let productosInfo = '';
        if (validar.existe(ventaDetalle) && 
            validar.esObjeto(ventaDetalle) &&
            validar.existe(ventaDetalle.detalles) &&
            validar.esArray(ventaDetalle.detalles) &&
            ventaDetalle.detalles.length > 0) {
            
            const detallesValidos = ventaDetalle.detalles.filter(d => validar.existe(d));
            
            if (detallesValidos.length > 0) {
                productosInfo = `
                    <div class="modal-detalle-section">
                        <h4 style="margin-bottom: 1rem; color: var(--primary-color);">🛍️ Productos Vendidos</h4>
                        <div style="background: var(--bg-color); padding: 1.25rem; border-radius: 10px; max-height: 300px; overflow-y: auto;">
                            <table style="width: 100%; border-collapse: collapse;">
                                <thead>
                                    <tr style="border-bottom: 2px solid var(--border-color);">
                                        <th style="text-align: left; padding: 0.75rem 0.5rem; color: var(--text-light); font-size: 0.9rem;">Producto</th>
                                        <th style="text-align: center; padding: 0.75rem 0.5rem; color: var(--text-light); font-size: 0.9rem;">Cant.</th>
                                        <th style="text-align: right; padding: 0.75rem 0.5rem; color: var(--text-light); font-size: 0.9rem;">Precio Unit.</th>
                                        <th style="text-align: right; padding: 0.75rem 0.5rem; color: var(--text-light); font-size: 0.9rem;">Subtotal</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${detallesValidos.map(detalle => {
                                        try {
                                            const productoNombre = (validar.existe(detalle.producto) && 
                                                validar.esObjeto(detalle.producto) && 
                                                validar.existe(detalle.producto.nombre))
                                                ? validar.sanitizarTexto(detalle.producto.nombre)
                                                : 'Producto eliminado';
                                            
                                            const cantidad = validar.obtenerNumero(detalle.cantidad, 0);
                                            const precioUnitario = validar.obtenerNumero(detalle.precioUnitario, 0);
                                            const subtotal = cantidad * precioUnitario;
                                            
                                            return `
                                                <tr style="border-bottom: 1px solid var(--border-color);">
                                                    <td style="padding: 0.75rem 0.5rem; font-weight: 600;">${productoNombre}</td>
                                                    <td style="text-align: center; padding: 0.75rem 0.5rem;">${cantidad}</td>
                                                    <td style="text-align: right; padding: 0.75rem 0.5rem;">S/ ${precioUnitario.toFixed(2)}</td>
                                                    <td style="text-align: right; padding: 0.75rem 0.5rem; font-weight: 600; color: var(--primary-color);">S/ ${subtotal.toFixed(2)}</td>
                                                </tr>
                                            `;
                                        } catch (error) {
                                            console.error('Error al procesar detalle:', error);
                                            return '';
                                        }
                                    }).filter(html => html !== '').join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>
                `;
            }
        }
    
        // Métodos de pago
        let metodosPagoInfo = '';
        const metodoIconos = {
            'EFECTIVO': '💵',
            'TARJETA': '💳',
            'TRANSFERENCIA': '🏦',
            'CHEQUE': '📝',
            'YAPE': '📱',
            'PLIN': '📱'
        };
        
        if (validar.existe(ventaDetalle) && 
            validar.esObjeto(ventaDetalle) &&
            validar.existe(ventaDetalle.pagos) &&
            validar.esArray(ventaDetalle.pagos) &&
            ventaDetalle.pagos.length > 0) {
            
            const pagosValidos = ventaDetalle.pagos.filter(p => validar.existe(p) && validar.existe(p.metodoPago));
            
            if (pagosValidos.length > 0) {
                metodosPagoInfo = `
                    <div class="modal-detalle-section">
                        <h4 style="margin-bottom: 1rem; color: var(--primary-color);">💳 Métodos de Pago Utilizados</h4>
                        <div style="background: var(--bg-color); padding: 1.25rem; border-radius: 10px;">
                            ${pagosValidos.map(pago => {
                                try {
                                    const metodoPago = validar.sanitizarTexto(String(pago.metodoPago));
                                    const icono = validar.existe(metodoIconos[metodoPago]) ? metodoIconos[metodoPago] : '💰';
                                    const monto = validar.obtenerNumero(pago.monto, 0);
                                    const referencia = validar.existe(pago.referencia) ? validar.sanitizarTexto(pago.referencia) : '';
                                    
                                    return `
                                        <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.75rem 0; border-bottom: 1px solid var(--border-color);">
                                            <div>
                                                <span style="font-size: 1.25rem; margin-right: 0.5rem;">${icono}</span>
                                                <strong>${metodoPago}</strong>
                                                ${referencia ? `<div style="font-size: 0.85rem; color: var(--text-light); margin-top: 0.25rem;">Ref: ${referencia}</div>` : ''}
                                            </div>
                                            <strong style="font-size: 1.1rem; color: var(--primary-color);">S/ ${monto.toFixed(2)}</strong>
                                        </div>
                                    `;
                                } catch (error) {
                                    console.error('Error al procesar pago:', error);
                                    return '';
                                }
                            }).filter(html => html !== '').join('')}
                        </div>
                    </div>
                `;
            }
        } else if (validar.existe(ventaDetalle) && 
                   validar.esObjeto(ventaDetalle) && 
                   validar.existe(ventaDetalle.metodoPago)) {
            const metodoPago = validar.sanitizarTexto(String(ventaDetalle.metodoPago));
            const icono = validar.existe(metodoIconos[metodoPago]) ? metodoIconos[metodoPago] : '💰';
            metodosPagoInfo = `
                <div class="modal-detalle-section">
                    <h4 style="margin-bottom: 1rem; color: var(--primary-color);">💳 Método de Pago</h4>
                    <div style="background: var(--bg-color); padding: 1.25rem; border-radius: 10px; text-align: center;">
                        <span style="font-size: 2rem; margin-right: 0.5rem;">${icono}</span>
                        <strong style="font-size: 1.2rem;">${metodoPago}</strong>
                    </div>
                </div>
            `;
        }
        
        // Resumen financiero
        let resumenInfo = '';
        if (validar.existe(ventaDetalle) && validar.esObjeto(ventaDetalle)) {
            const subtotal = validar.obtenerNumero(ventaDetalle.subtotal, 0);
            const impuesto = validar.obtenerNumero(ventaDetalle.impuesto, 0);
            const total = validar.obtenerNumero(ventaDetalle.total, 0);
            const numeroFactura = validar.existe(ventaDetalle.numeroFactura) 
                ? validar.sanitizarTexto(ventaDetalle.numeroFactura)
                : '';
            
            resumenInfo = `
                <div class="modal-detalle-section">
                    <h4 style="margin-bottom: 1rem; color: var(--primary-color);">💰 Resumen Financiero</h4>
                    <div style="background: var(--bg-color); padding: 1.25rem; border-radius: 10px;">
                        <div style="display: flex; justify-content: space-between; margin-bottom: 0.75rem; padding-bottom: 0.75rem; border-bottom: 1px solid var(--border-color);">
                            <span style="color: var(--text-light);">Subtotal:</span>
                            <strong>S/ ${subtotal.toFixed(2)}</strong>
                        </div>
                        <div style="display: flex; justify-content: space-between; margin-bottom: 0.75rem; padding-bottom: 0.75rem; border-bottom: 1px solid var(--border-color);">
                            <span style="color: var(--text-light);">IGV (16%):</span>
                            <strong>S/ ${impuesto.toFixed(2)}</strong>
                        </div>
                        <div style="display: flex; justify-content: space-between; padding-top: 0.75rem; border-top: 2px solid var(--primary-color); margin-top: 0.75rem;">
                            <span style="font-size: 1.1rem; font-weight: 700; color: var(--primary-color);">TOTAL:</span>
                            <strong style="font-size: 1.3rem; color: var(--primary-color);">S/ ${total.toFixed(2)}</strong>
                        </div>
                    </div>
                </div>
            `;
        }
    
        // Validar concepto
        let concepto = 'Movimiento';
        if (validar.existe(ventaDetalle) && validar.esObjeto(ventaDetalle)) {
            const numeroFactura = validar.existe(ventaDetalle.numeroFactura) 
                ? validar.sanitizarTexto(ventaDetalle.numeroFactura)
                : '';
            concepto = `Venta ${numeroFactura}`;
        } else if (validar.existe(movimiento.origen)) {
            concepto = validar.sanitizarTexto(movimiento.origen);
        }
        
        // Validar usuario
        const usuarioNombre = validar.existe(movimiento.usuarioNombre) 
            ? validar.sanitizarTexto(movimiento.usuarioNombre)
            : 'Sistema';
        
        const modalContent = `
            <div class="modal-container" style="max-width: 700px;">
                <div class="modal-header">
                    <span class="modal-icon">📋</span>
                    <h3 class="modal-title">Detalle del Movimiento</h3>
                </div>
                <div class="modal-body" style="max-height: 70vh; overflow-y: auto;">
                    <div class="modal-detalle-section">
                        <h4 style="margin-bottom: 1rem; color: var(--primary-color);">📅 Información General</h4>
                        <div style="background: var(--bg-color); padding: 1.25rem; border-radius: 10px;">
                            <div style="margin-bottom: 0.75rem;">
                                <strong style="color: var(--text-light); font-size: 0.9rem;">Fecha y Hora:</strong>
                                <div style="font-size: 1rem; color: var(--text-color); margin-top: 0.25rem;">${fechaStr}</div>
                            </div>
                            <div style="margin-bottom: 0.75rem;">
                                <strong style="color: var(--text-light); font-size: 0.9rem;">Tipo:</strong>
                                <div style="margin-top: 0.25rem;">${tipoBadge}</div>
                            </div>
                            <div style="margin-bottom: 0.75rem;">
                                <strong style="color: var(--text-light); font-size: 0.9rem;">Concepto:</strong>
                                <div style="font-size: 1rem; color: var(--text-color); margin-top: 0.25rem;">${concepto}</div>
                            </div>
                            <div style="margin-bottom: 0.75rem;">
                                <strong style="color: var(--text-light); font-size: 0.9rem;">Monto:</strong>
                                <div style="font-size: 1.2rem; font-weight: 700; color: ${tipo === 'INGRESO' ? 'var(--success-color)' : 'var(--danger-color)'}; margin-top: 0.25rem;">
                                    ${tipo === 'INGRESO' ? '+' : '-'} S/ ${monto.toFixed(2)}
                                </div>
                            </div>
                            <div>
                                <strong style="color: var(--text-light); font-size: 0.9rem;">Usuario:</strong>
                                <div style="font-size: 1rem; color: var(--text-color); margin-top: 0.25rem;">${usuarioNombre}</div>
                            </div>
                        </div>
                    </div>
                    
                    ${clienteInfo}
                    ${productosInfo}
                    ${resumenInfo}
                    ${metodosPagoInfo}
                </div>
                <div class="modal-footer">
                    <button class="modal-btn modal-btn-primary" onclick="cerrarModalDetalleMovimiento()" style="width: 100%;">
                        Cerrar
                    </button>
                </div>
            </div>
        `;
        
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';
        overlay.innerHTML = modalContent;
        overlay.id = 'modalDetalleMovimiento';
        
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                cerrarModalDetalleMovimiento();
            }
        });
        
        document.body.appendChild(overlay);
        
        // Cerrar con ESC
        const handleEsc = (e) => {
            if (e.key === 'Escape') {
                cerrarModalDetalleMovimiento();
                document.removeEventListener('keydown', handleEsc);
            }
        };
        document.addEventListener('keydown', handleEsc);
    } catch (error) {
        console.error('Error al mostrar modal de detalle:', error);
        mostrarToast('Error al mostrar el detalle del movimiento', 'error');
    }
}

function cerrarModalDetalleMovimiento() {
    try {
        const modal = document.getElementById('modalDetalleMovimiento');
        if (modal) {
            modal.style.animation = 'fadeIn 0.2s ease-out reverse';
            setTimeout(() => {
                if (modal.parentNode) {
                    modal.remove();
                }
            }, 200);
        }
    } catch (error) {
        console.error('Error al cerrar modal:', error);
    }
}

function mostrarToast(mensaje, tipo = 'info') {
    try {
        if (!validar.esString(mensaje) || mensaje.trim() === '') {
            mensaje = 'Mensaje no disponible';
        }
        
        const tiposValidos = ['info', 'success', 'error', 'warning'];
        const tipoFinal = tiposValidos.includes(tipo) ? tipo : 'info';
        
        const toast = document.createElement('div');
        toast.className = `toast toast-${tipoFinal}`;
        toast.textContent = validar.sanitizarTexto(mensaje);
        document.body.appendChild(toast);
        
        setTimeout(() => {
            try {
                toast.style.animation = 'slideInRight 0.3s reverse';
                setTimeout(() => {
                    if (toast.parentNode) {
                        toast.remove();
                    }
                }, 300);
            } catch (error) {
                console.error('Error al remover toast:', error);
            }
        }, 2000);
    } catch (error) {
        console.error('Error al mostrar toast:', error);
    }
}
