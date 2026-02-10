import { FormEvent, useEffect, useState } from 'react';
import ToastStack from '../components/ToastStack';
import { useToasts } from '../hooks/useToasts';
import {
  configuracionApi,
  type ConfiguracionImpuesto,
  type MetodoPago,
  type ConfiguracionImpresora,
  type CreateImpuestoDto,
  type CreateMetodoPagoDto,
  type CreateImpresoraDto,
} from '../api/configuracion';

type Vista = 'impuestos' | 'metodos-pago' | 'impresoras';

export default function ConfiguracionPage() {
  const { toasts, showToast } = useToasts();
  const [vista, setVista] = useState<Vista>('impuestos');
  const [loading, setLoading] = useState(false);

  // Impuestos
  const [impuestos, setImpuestos] = useState<ConfiguracionImpuesto[]>([]);
  const [modalImpuesto, setModalImpuesto] = useState<{ open: boolean; impuesto: ConfiguracionImpuesto | null }>({
    open: false,
    impuesto: null,
  });
  const [formImpuesto, setFormImpuesto] = useState<CreateImpuestoDto>({
    nombre: '',
    codigo: '',
    porcentaje: 0,
    activo: true,
    descripcion: '',
    aplicaPorDefecto: false,
  });

  // Métodos de Pago
  const [metodosPago, setMetodosPago] = useState<MetodoPago[]>([]);
  const [modalMetodoPago, setModalMetodoPago] = useState<{ open: boolean; metodo: MetodoPago | null }>({
    open: false,
    metodo: null,
  });
  const [formMetodoPago, setFormMetodoPago] = useState<CreateMetodoPagoDto>({
    nombre: '',
    codigo: '',
    tipo: 'EFECTIVO',
    activo: true,
    requiereReferencia: false,
    permiteCambio: true,
    descripcion: '',
    orden: 0,
  });

  // Impresoras
  const [impresoras, setImpresoras] = useState<ConfiguracionImpresora[]>([]);
  const [modalImpresora, setModalImpresora] = useState<{ open: boolean; impresora: ConfiguracionImpresora | null }>({
    open: false,
    impresora: null,
  });
  const [formImpresora, setFormImpresora] = useState<CreateImpresoraDto>({
    nombre: '',
    tipo: 'TERMICA',
    activa: true,
    anchoPapel: 80,
    altoPapel: 200,
    margenSuperior: 0,
    margenInferior: 0,
    margenIzquierdo: 0,
    margenDerecho: 0,
    fuente: 'Arial',
    tamanoFuente: 12,
    cortarAutomatico: true,
    abrirCajon: false,
  });

  useEffect(() => {
    cargarDatos();
  }, [vista]);

  const cargarDatos = async () => {
    setLoading(true);
    try {
      if (vista === 'impuestos') {
        const data = await configuracionApi.impuestos.getAll();
        setImpuestos(data);
      } else if (vista === 'metodos-pago') {
        const data = await configuracionApi.metodosPago.getAll();
        setMetodosPago(data);
      } else if (vista === 'impresoras') {
        const data = await configuracionApi.impresoras.getAll();
        setImpresoras(data);
      }
    } catch (error: any) {
      showToast(`Error al cargar datos: ${error?.message ?? ''}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  // ========== IMPUESTOS ==========
  const abrirModalImpuesto = (impuesto?: ConfiguracionImpuesto) => {
    if (impuesto) {
      setFormImpuesto({
        nombre: impuesto.nombre,
        codigo: impuesto.codigo,
        porcentaje: impuesto.porcentaje,
        activo: impuesto.activo,
        descripcion: impuesto.descripcion || '',
        aplicaPorDefecto: impuesto.aplicaPorDefecto,
      });
      setModalImpuesto({ open: true, impuesto });
    } else {
      setFormImpuesto({
        nombre: '',
        codigo: '',
        porcentaje: 0,
        activo: true,
        descripcion: '',
        aplicaPorDefecto: false,
      });
      setModalImpuesto({ open: true, impuesto: null });
    }
  };

  const guardarImpuesto = async (event: FormEvent) => {
    event.preventDefault();
    try {
      if (modalImpuesto.impuesto) {
        await configuracionApi.impuestos.update(modalImpuesto.impuesto.id, formImpuesto);
        showToast('✅ Impuesto actualizado', 'success');
      } else {
        await configuracionApi.impuestos.create(formImpuesto);
        showToast('✅ Impuesto creado', 'success');
      }
      setModalImpuesto({ open: false, impuesto: null });
      await cargarDatos();
    } catch (error: any) {
      showToast(`Error: ${error?.message ?? ''}`, 'error');
    }
  };

  const eliminarImpuesto = async (id: number) => {
    if (!confirm('¿Eliminar este impuesto?')) return;
    try {
      await configuracionApi.impuestos.delete(id);
      showToast('✅ Impuesto eliminado', 'success');
      await cargarDatos();
    } catch (error: any) {
      showToast(`Error: ${error?.message ?? ''}`, 'error');
    }
  };

  // ========== MÉTODOS DE PAGO ==========
  const abrirModalMetodoPago = (metodo?: MetodoPago) => {
    if (metodo) {
      setFormMetodoPago({
        nombre: metodo.nombre,
        codigo: metodo.codigo,
        tipo: metodo.tipo,
        activo: metodo.activo,
        requiereReferencia: metodo.requiereReferencia,
        permiteCambio: metodo.permiteCambio,
        descripcion: metodo.descripcion || '',
        orden: metodo.orden,
      });
      setModalMetodoPago({ open: true, metodo });
    } else {
      setFormMetodoPago({
        nombre: '',
        codigo: '',
        tipo: 'EFECTIVO',
        activo: true,
        requiereReferencia: false,
        permiteCambio: true,
        descripcion: '',
        orden: 0,
      });
      setModalMetodoPago({ open: true, metodo: null });
    }
  };

  const guardarMetodoPago = async (event: FormEvent) => {
    event.preventDefault();
    try {
      if (modalMetodoPago.metodo) {
        await configuracionApi.metodosPago.update(modalMetodoPago.metodo.id, formMetodoPago);
        showToast('✅ Método de pago actualizado', 'success');
      } else {
        await configuracionApi.metodosPago.create(formMetodoPago);
        showToast('✅ Método de pago creado', 'success');
      }
      setModalMetodoPago({ open: false, metodo: null });
      await cargarDatos();
    } catch (error: any) {
      showToast(`Error: ${error?.message ?? ''}`, 'error');
    }
  };

  const eliminarMetodoPago = async (id: number) => {
    if (!confirm('¿Eliminar este método de pago?')) return;
    try {
      await configuracionApi.metodosPago.delete(id);
      showToast('✅ Método de pago eliminado', 'success');
      await cargarDatos();
    } catch (error: any) {
      showToast(`Error: ${error?.message ?? ''}`, 'error');
    }
  };

  // ========== IMPRESORAS ==========
  const abrirModalImpresora = (impresora?: ConfiguracionImpresora) => {
    if (impresora) {
      setFormImpresora({
        nombre: impresora.nombre,
        tipo: impresora.tipo,
        activa: impresora.activa,
        nombreImpresora: impresora.nombreImpresora || '',
        anchoPapel: impresora.anchoPapel,
        altoPapel: impresora.altoPapel,
        margenSuperior: impresora.margenSuperior,
        margenInferior: impresora.margenInferior,
        margenIzquierdo: impresora.margenIzquierdo,
        margenDerecho: impresora.margenDerecho,
        fuente: impresora.fuente,
        tamanoFuente: impresora.tamanoFuente,
        cortarAutomatico: impresora.cortarAutomatico,
        abrirCajon: impresora.abrirCajon,
        plantilla: impresora.plantilla || '',
      });
      setModalImpresora({ open: true, impresora });
    } else {
      setFormImpresora({
        nombre: '',
        tipo: 'TERMICA',
        activa: true,
        anchoPapel: 80,
        altoPapel: 200,
        margenSuperior: 0,
        margenInferior: 0,
        margenIzquierdo: 0,
        margenDerecho: 0,
        fuente: 'Arial',
        tamanoFuente: 12,
        cortarAutomatico: true,
        abrirCajon: false,
      });
      setModalImpresora({ open: true, impresora: null });
    }
  };

  const guardarImpresora = async (event: FormEvent) => {
    event.preventDefault();
    try {
      if (modalImpresora.impresora) {
        await configuracionApi.impresoras.update(modalImpresora.impresora.id, formImpresora);
        showToast('✅ Impresora actualizada', 'success');
      } else {
        await configuracionApi.impresoras.create(formImpresora);
        showToast('✅ Impresora creada', 'success');
      }
      setModalImpresora({ open: false, impresora: null });
      await cargarDatos();
    } catch (error: any) {
      showToast(`Error: ${error?.message ?? ''}`, 'error');
    }
  };

  const eliminarImpresora = async (id: number) => {
    if (!confirm('¿Eliminar esta impresora?')) return;
    try {
      await configuracionApi.impresoras.delete(id);
      showToast('✅ Impresora eliminada', 'success');
      await cargarDatos();
    } catch (error: any) {
      showToast(`Error: ${error?.message ?? ''}`, 'error');
    }
  };

  return (
    <section className="space-y-6">
      <div className="card flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="section-title">⚙️ Configuración Avanzada</h2>
          <p className="text-sm text-muted">Gestiona impuestos, métodos de pago e impresoras</p>
        </div>
        <div className="flex gap-2">
          <button
            className={`btn ${vista === 'impuestos' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setVista('impuestos')}
          >
            💰 Impuestos
          </button>
          <button
            className={`btn ${vista === 'metodos-pago' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setVista('metodos-pago')}
          >
            💳 Métodos de Pago
          </button>
          <button
            className={`btn ${vista === 'impresoras' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setVista('impresoras')}
          >
            🖨️ Impresoras
          </button>
        </div>
      </div>

      {/* VISTA IMPUESTOS */}
      {vista === 'impuestos' && (
        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-ink">💰 Impuestos</h3>
            <button className="btn btn-success" onClick={() => abrirModalImpuesto()}>
              ➕ Nuevo Impuesto
            </button>
          </div>
          {loading ? (
            <div className="py-8 text-center text-muted">Cargando...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-surface">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Nombre</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Código</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Porcentaje</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Estado</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Por Defecto</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {impuestos.map((impuesto) => (
                    <tr key={impuesto.id} className="hover:bg-surface">
                      <td className="px-4 py-3 font-semibold">{impuesto.nombre}</td>
                      <td className="px-4 py-3">{impuesto.codigo}</td>
                      <td className="px-4 py-3">{impuesto.porcentaje}%</td>
                      <td className="px-4 py-3">
                        <span className={`badge ${impuesto.activo ? 'badge-success' : 'badge-danger'}`}>
                          {impuesto.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {impuesto.aplicaPorDefecto && <span className="badge badge-info">Sí</span>}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <button className="btn btn-sm btn-primary" onClick={() => abrirModalImpuesto(impuesto)}>
                            ✏️
                          </button>
                          <button className="btn btn-sm btn-danger" onClick={() => eliminarImpuesto(impuesto.id)}>
                            🗑️
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* VISTA MÉTODOS DE PAGO */}
      {vista === 'metodos-pago' && (
        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-ink">💳 Métodos de Pago</h3>
            <button className="btn btn-success" onClick={() => abrirModalMetodoPago()}>
              ➕ Nuevo Método
            </button>
          </div>
          {loading ? (
            <div className="py-8 text-center text-muted">Cargando...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-surface">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Nombre</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Código</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Tipo</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Estado</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Orden</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {metodosPago.map((metodo) => (
                    <tr key={metodo.id} className="hover:bg-surface">
                      <td className="px-4 py-3 font-semibold">{metodo.nombre}</td>
                      <td className="px-4 py-3">{metodo.codigo}</td>
                      <td className="px-4 py-3">
                        <span className="badge badge-info">{metodo.tipo}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`badge ${metodo.activo ? 'badge-success' : 'badge-danger'}`}>
                          {metodo.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td className="px-4 py-3">{metodo.orden}</td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <button className="btn btn-sm btn-primary" onClick={() => abrirModalMetodoPago(metodo)}>
                            ✏️
                          </button>
                          <button className="btn btn-sm btn-danger" onClick={() => eliminarMetodoPago(metodo.id)}>
                            🗑️
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* VISTA IMPRESORAS */}
      {vista === 'impresoras' && (
        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-ink">🖨️ Impresoras</h3>
            <button className="btn btn-success" onClick={() => abrirModalImpresora()}>
              ➕ Nueva Impresora
            </button>
          </div>
          {loading ? (
            <div className="py-8 text-center text-muted">Cargando...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-surface">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Nombre</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Tipo</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Estado</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Tamaño Papel</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {impresoras.map((impresora) => (
                    <tr key={impresora.id} className="hover:bg-surface">
                      <td className="px-4 py-3 font-semibold">{impresora.nombre}</td>
                      <td className="px-4 py-3">
                        <span className="badge badge-info">{impresora.tipo}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`badge ${impresora.activa ? 'badge-success' : 'badge-danger'}`}>
                          {impresora.activa ? 'Activa' : 'Inactiva'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {impresora.anchoPapel}mm x {impresora.altoPapel}mm
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <button className="btn btn-sm btn-primary" onClick={() => abrirModalImpresora(impresora)}>
                            ✏️
                          </button>
                          <button className="btn btn-sm btn-danger" onClick={() => eliminarImpresora(impresora.id)}>
                            🗑️
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* MODALES */}
      {/* Modal Impuesto */}
      {modalImpuesto.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-card p-6 shadow-soft">
            <h3 className="text-lg font-semibold text-primary mb-4">
              {modalImpuesto.impuesto ? 'Editar Impuesto' : 'Nuevo Impuesto'}
            </h3>
            <form onSubmit={guardarImpuesto} className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="text-sm font-semibold text-ink">Nombre *</label>
                  <input
                    className="input-field"
                    value={formImpuesto.nombre}
                    onChange={(e) => setFormImpuesto((prev) => ({ ...prev, nombre: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold text-ink">Código *</label>
                  <input
                    className="input-field"
                    value={formImpuesto.codigo}
                    onChange={(e) => setFormImpuesto((prev) => ({ ...prev, codigo: e.target.value }))}
                    required
                  />
                </div>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="text-sm font-semibold text-ink">Porcentaje *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    className="input-field"
                    value={formImpuesto.porcentaje}
                    onChange={(e) => setFormImpuesto((prev) => ({ ...prev, porcentaje: Number(e.target.value) }))}
                    required
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold text-ink">Descripción</label>
                  <input
                    className="input-field"
                    value={formImpuesto.descripcion}
                    onChange={(e) => setFormImpuesto((prev) => ({ ...prev, descripcion: e.target.value }))}
                  />
                </div>
              </div>
              <div className="flex gap-4">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formImpuesto.activo}
                    onChange={(e) => setFormImpuesto((prev) => ({ ...prev, activo: e.target.checked }))}
                  />
                  <span className="text-sm">Activo</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formImpuesto.aplicaPorDefecto}
                    onChange={(e) => setFormImpuesto((prev) => ({ ...prev, aplicaPorDefecto: e.target.checked }))}
                  />
                  <span className="text-sm">Aplica por Defecto</span>
                </label>
              </div>
              <div className="flex justify-end gap-3">
                <button type="button" className="btn btn-secondary" onClick={() => setModalImpuesto({ open: false, impuesto: null })}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Método de Pago */}
      {modalMetodoPago.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-card p-6 shadow-soft">
            <h3 className="text-lg font-semibold text-primary mb-4">
              {modalMetodoPago.metodo ? 'Editar Método de Pago' : 'Nuevo Método de Pago'}
            </h3>
            <form onSubmit={guardarMetodoPago} className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="text-sm font-semibold text-ink">Nombre *</label>
                  <input
                    className="input-field"
                    value={formMetodoPago.nombre}
                    onChange={(e) => setFormMetodoPago((prev) => ({ ...prev, nombre: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold text-ink">Código *</label>
                  <input
                    className="input-field"
                    value={formMetodoPago.codigo}
                    onChange={(e) => setFormMetodoPago((prev) => ({ ...prev, codigo: e.target.value }))}
                    required
                  />
                </div>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="text-sm font-semibold text-ink">Tipo *</label>
                  <select
                    className="select-field"
                    value={formMetodoPago.tipo}
                    onChange={(e) => setFormMetodoPago((prev) => ({ ...prev, tipo: e.target.value as any }))}
                    required
                  >
                    <option value="EFECTIVO">Efectivo</option>
                    <option value="TARJETA">Tarjeta</option>
                    <option value="TRANSFERENCIA">Transferencia</option>
                    <option value="CHEQUE">Cheque</option>
                    <option value="CREDITO">Crédito</option>
                    <option value="MONEDERO">Monedero</option>
                    <option value="OTRO">Otro</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-semibold text-ink">Orden</label>
                  <input
                    type="number"
                    min="0"
                    className="input-field"
                    value={formMetodoPago.orden}
                    onChange={(e) => setFormMetodoPago((prev) => ({ ...prev, orden: Number(e.target.value) }))}
                  />
                </div>
              </div>
              <div>
                <label className="text-sm font-semibold text-ink">Descripción</label>
                <input
                  className="input-field"
                  value={formMetodoPago.descripcion}
                  onChange={(e) => setFormMetodoPago((prev) => ({ ...prev, descripcion: e.target.value }))}
                />
              </div>
              <div className="flex gap-4">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formMetodoPago.activo}
                    onChange={(e) => setFormMetodoPago((prev) => ({ ...prev, activo: e.target.checked }))}
                  />
                  <span className="text-sm">Activo</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formMetodoPago.requiereReferencia}
                    onChange={(e) => setFormMetodoPago((prev) => ({ ...prev, requiereReferencia: e.target.checked }))}
                  />
                  <span className="text-sm">Requiere Referencia</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formMetodoPago.permiteCambio}
                    onChange={(e) => setFormMetodoPago((prev) => ({ ...prev, permiteCambio: e.target.checked }))}
                  />
                  <span className="text-sm">Permite Cambio</span>
                </label>
              </div>
              <div className="flex justify-end gap-3">
                <button type="button" className="btn btn-secondary" onClick={() => setModalMetodoPago({ open: false, metodo: null })}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Impresora */}
      {modalImpresora.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-card p-6 shadow-soft max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-primary mb-4">
              {modalImpresora.impresora ? 'Editar Impresora' : 'Nueva Impresora'}
            </h3>
            <form onSubmit={guardarImpresora} className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="text-sm font-semibold text-ink">Nombre *</label>
                  <input
                    className="input-field"
                    value={formImpresora.nombre}
                    onChange={(e) => setFormImpresora((prev) => ({ ...prev, nombre: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold text-ink">Tipo *</label>
                  <select
                    className="select-field"
                    value={formImpresora.tipo}
                    onChange={(e) => setFormImpresora((prev) => ({ ...prev, tipo: e.target.value as any }))}
                    required
                  >
                    <option value="TERMICA">Térmica</option>
                    <option value="A4">A4</option>
                    <option value="ETIQUETA">Etiqueta</option>
                  </select>
                </div>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="text-sm font-semibold text-ink">Ancho Papel (mm)</label>
                  <input
                    type="number"
                    min="1"
                    className="input-field"
                    value={formImpresora.anchoPapel}
                    onChange={(e) => setFormImpresora((prev) => ({ ...prev, anchoPapel: Number(e.target.value) }))}
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold text-ink">Alto Papel (mm)</label>
                  <input
                    type="number"
                    min="1"
                    className="input-field"
                    value={formImpresora.altoPapel}
                    onChange={(e) => setFormImpresora((prev) => ({ ...prev, altoPapel: Number(e.target.value) }))}
                  />
                </div>
              </div>
              <div className="flex gap-4">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formImpresora.activa}
                    onChange={(e) => setFormImpresora((prev) => ({ ...prev, activa: e.target.checked }))}
                  />
                  <span className="text-sm">Activa</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formImpresora.cortarAutomatico}
                    onChange={(e) => setFormImpresora((prev) => ({ ...prev, cortarAutomatico: e.target.checked }))}
                  />
                  <span className="text-sm">Cortar Automático</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formImpresora.abrirCajon}
                    onChange={(e) => setFormImpresora((prev) => ({ ...prev, abrirCajon: e.target.checked }))}
                  />
                  <span className="text-sm">Abrir Cajón</span>
                </label>
              </div>
              <div className="flex justify-end gap-3">
                <button type="button" className="btn btn-secondary" onClick={() => setModalImpresora({ open: false, impresora: null })}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ToastStack toasts={toasts} />
    </section>
  );
}
