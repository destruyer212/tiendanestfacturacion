// Gestión de Configuración
let seccionActual = 'general';

document.addEventListener('DOMContentLoaded', () => {
    mostrarSeccion('general');
    cargarConfiguracion();
});

function mostrarSeccion(seccion) {
    // Ocultar todas las secciones
    document.querySelectorAll('[id^="seccion-"]').forEach(div => {
        div.style.display = 'none';
    });
    
    // Mostrar la sección seleccionada
    const seccionDiv = document.getElementById(`seccion-${seccion}`);
    if (seccionDiv) {
        seccionDiv.style.display = 'block';
    }
    
    // Actualizar botones
    document.querySelectorAll('#seccion-general').parentElement.previousElementSibling.querySelectorAll('button').forEach(btn => {
        btn.classList.remove('btn-primary');
        btn.classList.add('btn-secondary');
    });
    
    seccionActual = seccion;
}

async function cargarConfiguracion() {
    try {
        // Cargar configuración desde localStorage o API
        const config = JSON.parse(localStorage.getItem('configuracion') || '{}');
        
        // Aplicar valores a los formularios
        if (config.general) {
            document.getElementById('nombreSistema').value = config.general.nombreSistema || '';
            document.getElementById('moneda').value = config.general.moneda || 'PEN';
            document.getElementById('formatoFecha').value = config.general.formatoFecha || 'DD/MM/YYYY';
            document.getElementById('zonaHoraria').value = config.general.zonaHoraria || 'America/Lima';
            document.getElementById('mostrarStock').checked = config.general.mostrarStock !== false;
            document.getElementById('imprimirAutomatico').checked = config.general.imprimirAutomatico || false;
        }
        
        if (config.empresa) {
            document.getElementById('razonSocial').value = config.empresa.razonSocial || '';
            document.getElementById('ruc').value = config.empresa.ruc || '';
            document.getElementById('direccionEmpresa').value = config.empresa.direccion || '';
            document.getElementById('telefonoEmpresa').value = config.empresa.telefono || '';
            document.getElementById('emailEmpresa').value = config.empresa.email || '';
            document.getElementById('logoEmpresa').value = config.empresa.logo || '';
        }
        
        if (config.ventas) {
            document.getElementById('porcentajeIVA').value = config.ventas.porcentajeIVA || 16;
            document.getElementById('pagoEfectivo').checked = config.ventas.pagoEfectivo !== false;
            document.getElementById('pagoTarjeta').checked = config.ventas.pagoTarjeta !== false;
            document.getElementById('pagoTransferencia').checked = config.ventas.pagoTransferencia !== false;
            document.getElementById('pagoYape').checked = config.ventas.pagoYape || false;
            document.getElementById('requerirCliente').checked = config.ventas.requerirCliente || false;
            document.getElementById('permitirDescuentos').checked = config.ventas.permitirDescuentos !== false;
        }
        
        if (config.inventario) {
            document.getElementById('stockMinimo').value = config.inventario.stockMinimo || 10;
            document.getElementById('alertasStock').checked = config.inventario.alertasStock !== false;
            document.getElementById('controlLotes').checked = config.inventario.controlLotes || false;
            document.getElementById('ventaSinStock').checked = config.inventario.ventaSinStock || false;
        }
        
        // Cargar usuarios
        await cargarUsuarios();
    } catch (error) {
        console.error('Error al cargar configuración:', error);
    }
}

async function cargarUsuarios() {
    try {
        // Aquí iría la llamada a la API para cargar usuarios
        const tbody = document.getElementById('tablaUsuarios');
        tbody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; padding: 3rem; color: var(--text-light);">
                    <div class="spinner"></div>
                    <p>Cargando usuarios...</p>
                </td>
            </tr>
        `;
    } catch (error) {
        console.error('Error al cargar usuarios:', error);
    }
}

async function guardarConfiguracion(event, tipo) {
    event.preventDefault();
    
    try {
        const config = JSON.parse(localStorage.getItem('configuracion') || '{}');
        
        if (tipo === 'general') {
            config.general = {
                nombreSistema: document.getElementById('nombreSistema').value,
                moneda: document.getElementById('moneda').value,
                formatoFecha: document.getElementById('formatoFecha').value,
                zonaHoraria: document.getElementById('zonaHoraria').value,
                mostrarStock: document.getElementById('mostrarStock').checked,
                imprimirAutomatico: document.getElementById('imprimirAutomatico').checked
            };
        } else if (tipo === 'empresa') {
            config.empresa = {
                razonSocial: document.getElementById('razonSocial').value,
                ruc: document.getElementById('ruc').value,
                direccion: document.getElementById('direccionEmpresa').value,
                telefono: document.getElementById('telefonoEmpresa').value,
                email: document.getElementById('emailEmpresa').value,
                logo: document.getElementById('logoEmpresa').value
            };
        } else if (tipo === 'ventas') {
            config.ventas = {
                porcentajeIVA: parseFloat(document.getElementById('porcentajeIVA').value),
                pagoEfectivo: document.getElementById('pagoEfectivo').checked,
                pagoTarjeta: document.getElementById('pagoTarjeta').checked,
                pagoTransferencia: document.getElementById('pagoTransferencia').checked,
                pagoYape: document.getElementById('pagoYape').checked,
                requerirCliente: document.getElementById('requerirCliente').checked,
                permitirDescuentos: document.getElementById('permitirDescuentos').checked
            };
        } else if (tipo === 'inventario') {
            config.inventario = {
                stockMinimo: parseInt(document.getElementById('stockMinimo').value),
                alertasStock: document.getElementById('alertasStock').checked,
                controlLotes: document.getElementById('controlLotes').checked,
                ventaSinStock: document.getElementById('ventaSinStock').checked
            };
        }
        
        localStorage.setItem('configuracion', JSON.stringify(config));
        alert('Configuración guardada correctamente');
    } catch (error) {
        console.error('Error al guardar configuración:', error);
        alert('Error al guardar configuración');
    }
}

function abrirModalNuevoUsuario() {
    alert('Funcionalidad en desarrollo');
}

function crearBackup() {
    try {
        const config = localStorage.getItem('configuracion');
        const blob = new Blob([config], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `backup-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
        alert('Backup creado correctamente');
    } catch (error) {
        console.error('Error al crear backup:', error);
        alert('Error al crear backup');
    }
}

function restaurarBackup() {
    const input = document.getElementById('archivoBackup');
    const file = input.files[0];
    
    if (!file) {
        alert('Seleccione un archivo de backup');
        return;
    }
    
    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const config = JSON.parse(e.target.result);
            localStorage.setItem('configuracion', JSON.stringify(config));
            alert('Backup restaurado correctamente');
            cargarConfiguracion();
        } catch (error) {
            console.error('Error al restaurar backup:', error);
            alert('Error al restaurar backup. Verifique que el archivo sea válido.');
        }
    };
    reader.readAsText(file);
}
