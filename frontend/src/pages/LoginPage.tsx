import { FormEvent, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { API_BASE_URL } from '../api/client';
import { login } from '../auth/authApi';
import { getToken } from '../auth/storage';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const from = (location.state as { from?: { pathname?: string } })?.from?.pathname || '/';

  useEffect(() => {
    if (getToken()) {
      navigate('/');
    }
  }, [navigate]);

  useEffect(() => {
    if (!error) return;
    const timeoutId = window.setTimeout(() => setError(null), 5000);
    return () => window.clearTimeout(timeoutId);
  }, [error]);

  const verificarServidor = async () => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 5000);
    try {
      const response = await fetch(`${API_BASE_URL}/health`, {
        method: 'GET',
        signal: controller.signal,
      });
      return response.ok;
    } catch {
      return false;
    } finally {
      window.clearTimeout(timeoutId);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      try {
        await verificarServidor();
      } catch {
        // No bloquea el login si el health no responde
      }

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 30000);

      try {
        await login(username, password, controller.signal);
      } finally {
        window.clearTimeout(timeoutId);
      }

      navigate(from, { replace: true });
    } catch (err) {
      const maybeError = err as { name?: string; message?: string };
      if (
        maybeError?.name === 'AbortError' ||
        maybeError?.message?.includes('aborted') ||
        maybeError?.message?.includes('TIMEOUT')
      ) {
        setError(
          '⏱️ Tiempo de espera agotado. El servidor no respondió a tiempo. Verifica los logs del backend y MySQL.',
        );
      } else if (
        maybeError?.message?.includes('Failed to fetch') ||
        maybeError?.message?.includes('NetworkError') ||
        maybeError?.message?.includes('ERR_CONNECTION_REFUSED') ||
        maybeError?.message?.includes('ERR_INTERNET_DISCONNECTED')
      ) {
        setError('❌ No se pudo conectar al servidor. Verifica que esté corriendo en http://localhost:3000');
      } else {
        setError(maybeError?.message || 'Error al iniciar sesión. Verifica tus credenciales.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = (user: string) => {
    setUsername(user);
    setPassword('123456');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-light to-primary-dark px-6 py-10">
      <div className="mx-auto flex min-h-[80vh] w-full max-w-md flex-col justify-center">
        <div className="rounded-3xl bg-card p-10 shadow-[0_20px_60px_rgba(0,0,0,0.3)]">
          <div className="text-center">
            <h1 className="bg-gradient-to-br from-primary to-primary-dark bg-clip-text text-3xl font-extrabold text-transparent">
              🏪 Sistema POS
            </h1>
            <p className="mt-2 text-sm text-muted">Inicia sesión para continuar</p>
          </div>

          {error ? (
            <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          ) : null}

          {loading ? (
            <div className="mt-6 flex flex-col items-center gap-3 text-sm text-muted">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-border border-t-primary" />
              <p>Iniciando sesión...</p>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-ink" htmlFor="username">
                Usuario
              </label>
              <input
                type="text"
                id="username"
                name="username"
                required
                autoComplete="username"
                placeholder="Ingresa tu usuario"
                autoFocus
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="input-field"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-ink" htmlFor="password">
                Contraseña
              </label>
              <input
                type="password"
                id="password"
                name="password"
                required
                autoComplete="current-password"
                placeholder="Ingresa tu contraseña"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field"
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg w-full"
              disabled={loading}
            >
              🔐 Iniciar Sesión
            </button>
          </form>

          <div className="mt-8 border-t border-border pt-6">
            <h3 className="text-center text-xs font-semibold uppercase tracking-wide text-muted">
              👥 Usuarios de Prueba
            </h3>
            <div className="mt-4 space-y-2">
              <button
                type="button"
                onClick={() => handleDemo('admin')}
                className="flex w-full flex-col rounded-xl border border-transparent bg-bg px-4 py-3 text-left transition hover:border-primary hover:bg-card"
              >
                <span className="text-sm font-semibold text-primary">👑 Admin</span>
                <span className="text-xs text-muted">admin / 123456</span>
              </button>
              <button
                type="button"
                onClick={() => handleDemo('supervisor')}
                className="flex w-full flex-col rounded-xl border border-transparent bg-bg px-4 py-3 text-left transition hover:border-primary hover:bg-card"
              >
                <span className="text-sm font-semibold text-primary">👔 Supervisor</span>
                <span className="text-xs text-muted">supervisor / 123456</span>
              </button>
              <button
                type="button"
                onClick={() => handleDemo('vendedor1')}
                className="flex w-full flex-col rounded-xl border border-transparent bg-bg px-4 py-3 text-left transition hover:border-primary hover:bg-card"
              >
                <span className="text-sm font-semibold text-primary">💼 Vendedor</span>
                <span className="text-xs text-muted">vendedor1 / 123456</span>
              </button>
              <button
                type="button"
                onClick={() => handleDemo('cajero1')}
                className="flex w-full flex-col rounded-xl border border-transparent bg-bg px-4 py-3 text-left transition hover:border-primary hover:bg-card"
              >
                <span className="text-sm font-semibold text-primary">💰 Cajero</span>
                <span className="text-xs text-muted">cajero1 / 123456</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
