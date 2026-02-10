import { FormEvent, useEffect, useState } from 'react';
import ToastStack from '../components/ToastStack';
import { useToasts } from '../hooks/useToasts';
import { configuracionApi, type ConfiguracionSecreta } from '../api/configuracion';

type FormState = {
  key: string;
  label: string;
  description: string;
  token: string;
};

const initialForm: FormState = {
  key: 'peruapi_token',
  label: 'PeruAPI',
  description: 'Token para consultar RUC/DNI',
  token: '',
};

export default function ApiPage() {
  const { toasts, showToast } = useToasts();
  const [loading, setLoading] = useState(false);
  const [secretos, setSecretos] = useState<ConfiguracionSecreta[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<FormState>(initialForm);

  const cargarSecretos = async () => {
    setLoading(true);
    try {
      const data = await configuracionApi.secretos.getAll();
      setSecretos(data);
    } catch (error: any) {
      showToast(`Error al cargar APIs: ${error?.message ?? ''}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarSecretos();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setForm(initialForm);
  };

  const editarSecreto = (secreto: ConfiguracionSecreta) => {
    setEditingId(secreto.id);
    setForm({
      key: secreto.key,
      label: secreto.label,
      description: secreto.description || '',
      token: '',
    });
  };

  const guardarSecreto = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.key.trim() || !form.label.trim()) {
      showToast('Debe ingresar key y nombre', 'error');
      return;
    }
    if (!editingId && !form.token.trim()) {
      showToast('Debe ingresar el token', 'error');
      return;
    }

    try {
      if (editingId) {
        await configuracionApi.secretos.update(editingId, {
          label: form.label.trim(),
          description: form.description.trim() || undefined,
          token: form.token.trim() || undefined,
        });
        showToast('✅ API actualizada', 'success');
      } else {
        await configuracionApi.secretos.create({
          key: form.key.trim(),
          label: form.label.trim(),
          description: form.description.trim() || undefined,
          token: form.token.trim(),
        });
        showToast('✅ API guardada', 'success');
      }
      resetForm();
      cargarSecretos();
    } catch (error: any) {
      showToast(`Error al guardar API: ${error?.message ?? ''}`, 'error');
    }
  };

  return (
    <section className="space-y-6">
      <div className="card flex items-center justify-between gap-4">
        <div>
          <h2 className="section-title">🔌 API</h2>
          <p className="text-sm text-muted">Gestiona credenciales para servicios externos.</p>
        </div>
        <button className="btn btn-secondary" onClick={cargarSecretos} disabled={loading}>
          🔄 Actualizar
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="card space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-ink">Credenciales Guardadas</h3>
            <span className="text-xs text-muted">{secretos.length} items</span>
          </div>

          {loading ? (
            <div className="flex flex-col items-center gap-3 py-10 text-sm text-muted">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-border border-t-primary" />
              Cargando...
            </div>
          ) : secretos.length === 0 ? (
            <p className="text-sm text-muted">No hay credenciales registradas.</p>
          ) : (
            <div className="space-y-2">
              {secretos.map((secreto) => (
                <div
                  key={secreto.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-ink truncate">{secreto.label}</p>
                    <p className="text-xs text-muted truncate">{secreto.key}</p>
                    {secreto.description && (
                      <p className="text-xs text-muted truncate">{secreto.description}</p>
                    )}
                  </div>
                  <button className="btn btn-primary btn-sm" onClick={() => editarSecreto(secreto)}>
                    Editar
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-ink">
              {editingId ? 'Editar API' : 'Nueva API'}
            </h3>
            {editingId && (
              <button className="btn btn-secondary btn-sm" onClick={resetForm}>
                Cancelar
              </button>
            )}
          </div>

          <form onSubmit={guardarSecreto} className="space-y-4">
            <div>
              <label className="text-sm font-semibold text-ink">Key *</label>
              <input
                className="input-field"
                value={form.key}
                onChange={(event) => setForm((prev) => ({ ...prev, key: event.target.value }))}
                placeholder="peruapi_token"
                disabled={!!editingId}
              />
              {editingId && (
                <p className="text-xs text-muted mt-1">El key no se puede cambiar.</p>
              )}
            </div>
            <div>
              <label className="text-sm font-semibold text-ink">Nombre *</label>
              <input
                className="input-field"
                value={form.label}
                onChange={(event) => setForm((prev) => ({ ...prev, label: event.target.value }))}
                placeholder="PeruAPI"
              />
            </div>
            <div>
              <label className="text-sm font-semibold text-ink">Descripción</label>
              <input
                className="input-field"
                value={form.description}
                onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
                placeholder="Token para consultar RUC/DNI"
              />
            </div>
            <div>
              <label className="text-sm font-semibold text-ink">
                Token {editingId ? '(opcional)' : '*'}
              </label>
              <input
                className="input-field"
                value={form.token}
                onChange={(event) => setForm((prev) => ({ ...prev, token: event.target.value }))}
                placeholder={editingId ? 'Dejar en blanco para no cambiar' : 'Token de PeruAPI'}
              />
            </div>
            <div className="flex justify-end">
              <button className="btn btn-success" type="submit">
                {editingId ? 'Guardar cambios' : 'Guardar'}
              </button>
            </div>
          </form>
        </div>
      </div>

      <ToastStack toasts={toasts} />
    </section>
  );
}
