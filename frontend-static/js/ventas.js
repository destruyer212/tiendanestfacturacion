let productosVenta = [];
let carrito = [];
let codigoBarrasBuffer = '';
let ultimoTiempo = 0;

document.addEventListener('DOMContentLoaded', () => {
    cargarProductosVenta();
    inicializarEscaneoBarras();
});

// Inicializar escaneo de código de barras (pistola USB/HID)
function inicializarEscaneoBarras() {
    document.addEventListener('keypress', async (e) => {
        const ahora = Date.now();
        
        if (ahora - ultimoTiempo > 100) {
            codigoBarrasBuffer = '';
        }
        
        if (e.key === 'Enter') {
            if (codigoBarrasBuffer.length >= 8) {
                e.preventDefault();
                await buscarYAgregarPorCodigo(codigoBarrasBuffer.trim());
                codigoBarrasBuffer = '';
            }
        } else {
            codigoBarrasBuffer += e.key;
        }
        
        ultimoTiempo = ahora;
    });
}

// Buscar producto por código de barras o código interno y agregar al carrito
async function buscarYAgregarPorCodigo(codigo) {
    try {
        const producto = await productosAPI.buscarPorCodigo(codigo);
        agregarAlCarrito(producto.id);
        mostrarToast(`✓ ${producto.nombre} agregado`, 'success');
    } catch (error) {
        mostrarToast(`✗ Producto no encontrado: ${codigo}`, 'error');
    }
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
    }, 2000);
}

// Sistema de Modales Personalizados
function mostrarModalConfirmacion(opciones) {
    return new Promise((resolve) => {
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';
        
        const icono = opciones.icono || '⚠️';
        const titulo = opciones.titulo || 'Confirmar acción';
        const mensaje = opciones.mensaje || '¿Está seguro de realizar esta acción?';
        const textoConfirmar = opciones.textoConfirmar || 'Confirmar';
        const textoCancelar = opciones.textoCancelar || 'Cancelar';
        const tipoConfirmar = opciones.tipoConfirmar || 'danger'; // 'danger' o 'primary'
        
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
        
        // Guardar la función resolve en el overlay para poder usarla después
        overlay._resolve = resolve;
        
        // Cerrar al hacer clic fuera del modal
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                cerrarModalConfirmacion(false);
            }
        });
        
        // Cerrar con ESC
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

// Modal de información/éxito (sin botón de cancelar)
function mostrarModalExito(opciones) {
    return new Promise((resolve) => {
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';
        
        const icono = opciones.icono || '✅';
        const titulo = opciones.titulo || 'Éxito';
        const mensaje = opciones.mensaje || 'Operación realizada con éxito';
        const textoAceptar = opciones.textoAceptar || 'Aceptar';
        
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
                    <button class="modal-btn modal-btn-primary" onclick="cerrarModalExito()" style="width: 100%;">
                        ${textoAceptar}
                    </button>
                </div>
            </div>
        `;
        
        document.body.appendChild(overlay);
        overlay._resolve = resolve;
        
        // Cerrar al hacer clic fuera del modal
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                cerrarModalExito();
            }
        });
        
        // Cerrar con ESC
        const handleEsc = (e) => {
            if (e.key === 'Escape') {
                cerrarModalExito();
                document.removeEventListener('keydown', handleEsc);
            }
        };
        document.addEventListener('keydown', handleEsc);
    });
}

function cerrarModalExito() {
    const overlay = document.querySelector('.modal-overlay');
    if (overlay) {
        overlay.style.animation = 'fadeIn 0.2s ease-out reverse';
        setTimeout(() => {
            if (overlay._resolve) {
                overlay._resolve(true);
            }
            overlay.remove();
        }, 200);
    }
}

async function cargarProductosVenta() {
    try {
        productosVenta = await productosAPI.getAll();
        mostrarProductosVenta(productosVenta);
    } catch (error) {
        console.error('Error al cargar productos:', error);
    }
}

function mostrarProductosVenta(productos) {
    const lista = document.getElementById('listaProductos');
    if (productos.length === 0) {
        lista.innerHTML = '<p class="loading">No hay productos disponibles</p>';
        return;
    }

    lista.innerHTML = productos
        .filter(p => p.activo && p.stock > 0)
        .map(producto => {
            const codigoBarras = producto.codigoBarras ? `<br><small style="color: var(--text-light);">📊 ${producto.codigoBarras}</small>` : '';
            return `
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 1rem; border: 2px solid var(--border-color); border-radius: 12px; margin-bottom: 0.75rem; transition: all 0.3s; background: white;" 
                     onmouseover="this.style.borderColor='var(--primary-color)'; this.style.boxShadow='var(--shadow-md)'"
                     onmouseout="this.style.borderColor='var(--border-color)'; this.style.boxShadow='none'">
                    <div style="flex: 1;">
                        <strong style="font-size: 1.05rem; color: var(--text-color);">${producto.nombre}</strong>
                        <div style="margin-top: 0.5rem; display: flex; gap: 1rem; font-size: 0.9rem;">
                            <span style="color: var(--text-light);">📦 Stock: <strong style="color: ${producto.stock < 10 ? 'var(--warning-color)' : 'var(--success-color)'}">${producto.stock}</strong></span>
                            <span style="color: var(--text-light);">💰 Precio: <strong style="color: var(--primary-color);">S/ ${parseFloat(producto.precio).toFixed(2)}</strong></span>
                        </div>
                        ${codigoBarras}
                    </div>
                    <button class="btn btn-primary btn-icon" onclick="agregarAlCarrito(${producto.id})" style="margin-left: 1rem;" title="Agregar al carrito">
                        ➕
                    </button>
                </div>
            `;
        }).join('');
}

function buscarProducto() {
    const busqueda = document.getElementById('buscarProductoVenta').value.toLowerCase();
    const productosFiltrados = productosVenta.filter(p => 
        p.nombre.toLowerCase().includes(busqueda) ||
        (p.codigo && p.codigo.toLowerCase().includes(busqueda)) ||
        (p.codigoBarras && p.codigoBarras.toLowerCase().includes(busqueda))
    );
    mostrarProductosVenta(productosFiltrados);
}

function agregarAlCarrito(productoId) {
    const producto = productosVenta.find(p => p.id === productoId);
    if (!producto) return;

    const itemExistente = carrito.find(item => item.productoId === productoId);
    if (itemExistente) {
        if (itemExistente.cantidad >= producto.stock) {
            mostrarToast('⚠️ Stock insuficiente', 'error');
            return;
        }
        itemExistente.cantidad++;
    } else {
        carrito.push({
            productoId: producto.id,
            nombre: producto.nombre,
            precioUnitario: parseFloat(producto.precio),
            cantidad: 1
        });
    }

    actualizarCarrito();
    mostrarToast(`✓ ${producto.nombre} agregado`, 'success');
}

async function eliminarDelCarrito(index) {
    const item = carrito[index];
    
    // Mostrar modal de confirmación
    const confirmado = await mostrarModalConfirmacion({
        icono: '🗑️',
        titulo: 'Eliminar Producto',
        mensaje: `¿Desea eliminar <strong>"${item.nombre}"</strong> del carrito?`,
        textoConfirmar: 'Eliminar',
        textoCancelar: 'Cancelar',
        tipoConfirmar: 'danger'
    });
    
    if (confirmado) {
        carrito.splice(index, 1);
        actualizarCarrito();
        mostrarToast(`🗑️ ${item.nombre} eliminado`, 'info');
    }
}

function actualizarCantidad(index, cambio) {
    const item = carrito[index];
    const producto = productosVenta.find(p => p.id === item.productoId);
    
    const nuevaCantidad = item.cantidad + cambio;
    if (nuevaCantidad < 1) {
        eliminarDelCarrito(index);
        return;
    }
    if (nuevaCantidad > producto.stock) {
        mostrarToast('⚠️ Stock insuficiente', 'error');
        return;
    }
    
    item.cantidad = nuevaCantidad;
    actualizarCarrito();
}

async function limpiarCarrito() {
    if (carrito.length === 0) return;
    
    // Mostrar modal de confirmación
    const confirmado = await mostrarModalConfirmacion({
        icono: '🗑️',
        titulo: 'Limpiar Carrito',
        mensaje: '¿Está seguro de limpiar el carrito? Se eliminarán todos los productos agregados.',
        textoConfirmar: 'Limpiar',
        textoCancelar: 'Cancelar',
        tipoConfirmar: 'danger'
    });
    
    if (confirmado) {
        carrito = [];
        actualizarCarrito();
        mostrarToast('🗑️ Carrito limpiado', 'info');
    }
}

function actualizarCarrito() {
    const carritoDiv = document.getElementById('carritoVenta');
    
    if (carrito.length === 0) {
        carritoDiv.innerHTML = `
            <div style="text-align: center; padding: 3rem; color: var(--text-light);">
                <div style="font-size: 4rem; margin-bottom: 1rem;">🛒</div>
                <p>Agregue productos al carrito</p>
                <small>Use la pistola de código de barras o busque manualmente</small>
            </div>
        `;
        document.getElementById('subtotal').textContent = 'S/ 0.00';
        document.getElementById('impuesto').textContent = 'S/ 0.00';
        document.getElementById('total').textContent = 'S/ 0.00';
        return;
    }

    let subtotal = 0;
    carritoDiv.innerHTML = carrito.map((item, index) => {
        const itemTotal = item.precioUnitario * item.cantidad;
        subtotal += itemTotal;
        return `
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 1rem; border: 2px solid var(--border-color); border-radius: 12px; margin-bottom: 0.75rem; background: white; transition: all 0.3s;"
                 onmouseover="this.style.borderColor='var(--primary-color)'; this.style.boxShadow='var(--shadow-sm)'"
                 onmouseout="this.style.borderColor='var(--border-color)'; this.style.boxShadow='none'">
                <div style="flex: 1;">
                    <strong style="font-size: 1.05rem;">${item.nombre}</strong>
                    <div style="margin-top: 0.5rem; color: var(--text-light); font-size: 0.9rem;">
                        S/ ${item.precioUnitario.toFixed(2)} × ${item.cantidad} = <strong style="color: var(--primary-color);">S/ ${itemTotal.toFixed(2)}</strong>
                    </div>
                </div>
                <div style="display: flex; align-items: center; gap: 0.75rem; margin-left: 1rem;">
                    <button class="btn btn-icon btn-secondary" onclick="actualizarCantidad(${index}, -1)" title="Disminuir">➖</button>
                    <span style="font-weight: 700; font-size: 1.1rem; min-width: 30px; text-align: center;">${item.cantidad}</span>
                    <button class="btn btn-icon btn-secondary" onclick="actualizarCantidad(${index}, 1)" title="Aumentar">➕</button>
                    <button class="btn btn-icon btn-danger" onclick="eliminarDelCarrito(${index})" title="Eliminar del carrito" style="margin-left: 0.5rem;">🗑️</button>
                </div>
            </div>
        `;
    }).join('');

    const impuesto = subtotal * 0.16;
    const total = subtotal + impuesto;

    document.getElementById('subtotal').textContent = `S/ ${subtotal.toFixed(2)}`;
    document.getElementById('impuesto').textContent = `S/ ${impuesto.toFixed(2)}`;
    document.getElementById('total').textContent = `S/ ${total.toFixed(2)}`;
}

// Función para eliminar método de pago (cuando se implemente la funcionalidad de pagos múltiples)
// Esta función debe ser llamada desde el botón de eliminar que está debajo del total
async function eliminarMetodoPago(index, nombreMetodo) {
    // Mostrar modal de confirmación
    const confirmado = await mostrarModalConfirmacion({
        icono: '💳',
        titulo: 'Eliminar Método de Pago',
        mensaje: `¿Desea eliminar el método de pago <strong>"${nombreMetodo}"</strong>?`,
        textoConfirmar: 'Eliminar',
        textoCancelar: 'Cancelar',
        tipoConfirmar: 'danger'
    });
    
    if (confirmado) {
        // Aquí se implementará la lógica para eliminar el método de pago
        // Por ejemplo: pagos.splice(index, 1);
        // actualizarResumenPagos();
        mostrarToast(`🗑️ Método de pago "${nombreMetodo}" eliminado`, 'info');
    }
}

async function procesarVenta() {
    if (carrito.length === 0) {
        mostrarToast('⚠️ El carrito está vacío', 'error');
        return;
    }

    const metodoPago = document.getElementById('metodoPago').value;
    const detalles = carrito.map(item => ({
        productoId: item.productoId,
        cantidad: item.cantidad,
        precioUnitario: item.precioUnitario
    }));

    try {
        const venta = await ventasAPI.create({
            detalles,
            metodoPago
        });

        mostrarToast(`✅ Venta procesada: ${venta.numeroFactura} - Total: S/ ${parseFloat(venta.total).toFixed(2)}`, 'success');
        
        // Mostrar modal de éxito personalizado
        setTimeout(() => {
            const metodoPagoTexto = {
                'EFECTIVO': '💵 Efectivo',
                'TARJETA': '💳 Tarjeta',
                'TRANSFERENCIA': '🏦 Transferencia',
                'CHEQUE': '📝 Cheque',
                'YAPE': '📱 Yape',
                'PLIN': '📱 Plin'
            }[metodoPago] || metodoPago;
            
            mostrarModalExito({
                icono: '🎉',
                titulo: 'VENTA EXITOSA',
                mensaje: `
                    <div class="modal-exito-content">
                        <div class="modal-exito-icon">🎉</div>
                        <div class="modal-exito-title">VENTA EXITOSA</div>
                        <div class="modal-exito-details">
                            <div class="modal-exito-factura">
                                <span class="modal-exito-label">Factura:</span>
                                <span class="modal-exito-value">${venta.numeroFactura}</span>
                            </div>
                            <div class="modal-exito-row">
                                <span class="modal-exito-label">Subtotal:</span>
                                <strong>S/ ${parseFloat(venta.subtotal).toFixed(2)}</strong>
                            </div>
                            <div class="modal-exito-row">
                                <span class="modal-exito-label">IVA:</span>
                                <strong>S/ ${parseFloat(venta.impuesto).toFixed(2)}</strong>
                            </div>
                            <div class="modal-exito-total">
                                <span class="modal-exito-label-total">TOTAL:</span>
                                <strong class="modal-exito-value-total">S/ ${parseFloat(venta.total).toFixed(2)}</strong>
                            </div>
                            <div class="modal-exito-pago">
                                <span class="modal-exito-label">Método de Pago:</span>
                                <strong>${metodoPagoTexto}</strong>
                            </div>
                        </div>
                    </div>
                `,
                textoAceptar: 'Aceptar'
            });
        }, 500);
        
        carrito = [];
        actualizarCarrito();
        cargarProductosVenta();
    } catch (error) {
        console.error('Error al procesar venta:', error);
        mostrarToast('❌ Error: ' + error.message, 'error');
    }
}
