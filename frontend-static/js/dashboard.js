document.addEventListener('DOMContentLoaded', () => {
    cargarEstadisticas();
});

async function cargarEstadisticas() {
    try {
        const [inventario, productos, clientes] = await Promise.all([
            inventarioAPI.getCompleto(),
            productosAPI.getAll(),
            clientesAPI.getAll()
        ]);

        const resumen = inventario.resumen || {};
        const totalProductos = productos.length;
        const totalClientes = clientes.length;

        mostrarEstadisticas({
            totalProductos,
            totalStock: resumen.totalStock || 0,
            valorTotal: resumen.valorTotal || 0,
            totalClientes
        });
    } catch (error) {
        console.error('Error al cargar estadísticas:', error);
    }
}

function mostrarEstadisticas(stats) {
    const contenedor = document.getElementById('estadisticasDashboard');
    if (!contenedor) return;

    contenedor.innerHTML = `
        <div class="resumen-card info">
            <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 1rem;">
                <h3>Total Productos</h3>
                <span style="font-size: 2rem;">📦</span>
            </div>
            <p class="resumen-valor">${stats.totalProductos}</p>
            <p style="color: var(--text-light); font-size: 0.85rem; margin-top: 0.5rem;">Productos activos</p>
        </div>
        <div class="resumen-card success">
            <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 1rem;">
                <h3>Total Stock</h3>
                <span style="font-size: 2rem;">📊</span>
            </div>
            <p class="resumen-valor">${stats.totalStock.toLocaleString('es-PE')}</p>
            <p style="color: var(--text-light); font-size: 0.85rem; margin-top: 0.5rem;">Unidades disponibles</p>
        </div>
        <div class="resumen-card">
            <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 1rem;">
                <h3>Valor Inventario</h3>
                <span style="font-size: 2rem;">💵</span>
            </div>
            <p class="resumen-valor" style="font-size: 2rem;">S/ ${parseFloat(stats.valorTotal).toLocaleString('es-PE', { minimumFractionDigits: 2 })}</p>
            <p style="color: var(--text-light); font-size: 0.85rem; margin-top: 0.5rem;">Valor total</p>
        </div>
        <div class="resumen-card">
            <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 1rem;">
                <h3>Total Clientes</h3>
                <span style="font-size: 2rem;">👥</span>
            </div>
            <p class="resumen-valor">${stats.totalClientes}</p>
            <p style="color: var(--text-light); font-size: 0.85rem; margin-top: 0.5rem;">Clientes registrados</p>
        </div>
    `;
}
