import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { clearAuth, getUser } from '../auth/storage';
import { useEffect, useState } from 'react';

const navItems = [
  { to: '/', label: '📊 Dashboard', end: true },
  { to: '/ventas', label: '💰 Ventas', group: 'ventas' as const },
  { to: '/caja', label: '💵 Caja', group: 'ventas' as const },
  { to: '/inventario', label: '📦 Inventario', group: 'inventario' as const },
  { to: '/kardex', label: '📋 Kardex', group: 'inventario' as const },
  { to: '/productos', label: '🛍️ Productos', group: 'inventario' as const },
  { to: '/categorias', label: '📁 Categorías', group: 'inventario' as const },
  { to: '/compras', label: '🛒 Compras', group: 'compras' as const },
  { to: '/proveedores', label: '🚚 Proveedores', group: 'compras' as const },
  { to: '/configuracion', label: '⚙️ Config', group: 'config' as const },
  { to: '/api', label: '🔌 API', group: 'config' as const },
  { to: '/auditoria', label: '📋 Auditoría', group: 'config' as const },
  { to: '/clientes', label: '👥 Clientes' },
  { to: '/reportes', label: '📈 Reportes' },
];

const groups = {
  ventas: { label: '💰 Ventas', items: navItems.filter((i) => i.group === 'ventas') },
  inventario: { label: '📦 Inventario', items: navItems.filter((i) => i.group === 'inventario') },
  compras: { label: '🛒 Compras', items: navItems.filter((i) => i.group === 'compras') },
  config: { label: '⚙️ Configuración', items: navItems.filter((i) => i.group === 'config') },
};

const standaloneItems = navItems.filter((item) => !item.group);

export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = getUser();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [openMenus, setOpenMenus] = useState<{
    config: boolean;
    inventario: boolean;
    compras: boolean;
    ventas: boolean;
  }>({
    config: false,
    inventario: false,
    compras: false,
    ventas: false,
  });

  const handleLogout = () => {
    clearAuth();
    navigate('/login');
  };

  useEffect(() => {
    const path = location.pathname;
    const isInGroup = (groupKey: keyof typeof groups) =>
      groups[groupKey].items.some((item) => item.to === path);

    setOpenMenus((prev) => ({
      ...prev,
      ventas: prev.ventas || isInGroup('ventas'),
      inventario: prev.inventario || isInGroup('inventario'),
      compras: prev.compras || isInGroup('compras'),
      config: prev.config || isInGroup('config'),
    }));
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-bg to-border relative">
      {/* Sidebar */}
      <aside
        className="bg-gradient-to-b from-primary to-primary-dark text-white shadow-soft transition-all duration-300 flex flex-col z-50"
        style={{ 
          position: 'fixed',
          left: 0,
          top: 0,
          bottom: 0,
          height: '100vh', 
          width: sidebarOpen ? '16rem' : '5rem'
        }}
      >
        {/* Header del Sidebar */}
        <div className="p-4 border-b border-white/20 flex items-center justify-between">
          {sidebarOpen && (
            <h1 className="text-lg font-extrabold tracking-tight whitespace-nowrap">
              🏪 Sistema POS
            </h1>
          )}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 rounded-lg hover:bg-white/20 transition"
            title={sidebarOpen ? 'Contraer' : 'Expandir'}
          >
            {sidebarOpen ? '◀' : '▶'}
          </button>
        </div>

        {/* Información del Usuario */}
        {sidebarOpen && user && (
          <div className="p-4 border-b border-white/20">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-xl">
                👤
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate">{user.nombre}</p>
                <p className="text-xs text-white/70 truncate">{user.rol}</p>
              </div>
            </div>
          </div>
        )}

        {/* Navegación */}
        <nav className="flex-1 overflow-y-auto p-2">
          <ul className="space-y-1">
            <li>
              <button
                type="button"
                className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-white/80 hover:text-white hover:bg-white/20 transition"
                onClick={() => setOpenMenus((prev) => ({ ...prev, ventas: !prev.ventas }))}
                title={!sidebarOpen ? groups.ventas.label : ''}
              >
                <span className="flex items-center gap-3">
                  <span className="text-xl flex-shrink-0">{groups.ventas.label.split(' ')[0]}</span>
                  {sidebarOpen && (
                    <span className="text-sm font-semibold whitespace-nowrap truncate">
                      {groups.ventas.label.substring(groups.ventas.label.indexOf(' ') + 1)}
                    </span>
                  )}
                </span>
                {sidebarOpen && <span className="text-xs">{openMenus.ventas ? '▲' : '▼'}</span>}
              </button>
              {openMenus.ventas && (
                <ul className="mt-1 space-y-1 pl-3">
                  {groups.ventas.items.map((item) => (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        className={({ isActive }: { isActive: boolean }) =>
                          `flex items-center gap-3 px-3 py-2 rounded-xl transition-all ${
                            isActive
                              ? 'bg-white/30 text-white shadow-lg'
                              : 'text-white/80 hover:text-white hover:bg-white/20'
                          }`
                        }
                        title={!sidebarOpen ? item.label : ''}
                      >
                        <span className="text-xl flex-shrink-0">{item.label.split(' ')[0]}</span>
                        {sidebarOpen && (
                          <span className="text-sm font-semibold whitespace-nowrap truncate">
                            {item.label.substring(item.label.indexOf(' ') + 1)}
                          </span>
                        )}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              )}
            </li>
            {standaloneItems.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }: { isActive: boolean }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                      isActive
                        ? 'bg-white/30 text-white shadow-lg'
                        : 'text-white/80 hover:text-white hover:bg-white/20'
                    }`
                  }
                  title={!sidebarOpen ? item.label : ''}
                >
                  <span className="text-xl flex-shrink-0">{item.label.split(' ')[0]}</span>
                  {sidebarOpen && (
                    <span className="text-sm font-semibold whitespace-nowrap truncate">
                      {item.label.substring(item.label.indexOf(' ') + 1)}
                    </span>
                  )}
                </NavLink>
              </li>
            ))}
            <li>
              <button
                type="button"
                className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-white/80 hover:text-white hover:bg-white/20 transition"
                onClick={() => setOpenMenus((prev) => ({ ...prev, inventario: !prev.inventario }))}
                title={!sidebarOpen ? groups.inventario.label : ''}
              >
                <span className="flex items-center gap-3">
                  <span className="text-xl flex-shrink-0">{groups.inventario.label.split(' ')[0]}</span>
                  {sidebarOpen && (
                    <span className="text-sm font-semibold whitespace-nowrap truncate">
                      {groups.inventario.label.substring(groups.inventario.label.indexOf(' ') + 1)}
                    </span>
                  )}
                </span>
                {sidebarOpen && <span className="text-xs">{openMenus.inventario ? '▲' : '▼'}</span>}
              </button>
              {openMenus.inventario && (
                <ul className="mt-1 space-y-1 pl-3">
                  {groups.inventario.items.map((item) => (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        className={({ isActive }: { isActive: boolean }) =>
                          `flex items-center gap-3 px-3 py-2 rounded-xl transition-all ${
                            isActive
                              ? 'bg-white/30 text-white shadow-lg'
                              : 'text-white/80 hover:text-white hover:bg-white/20'
                          }`
                        }
                        title={!sidebarOpen ? item.label : ''}
                      >
                        <span className="text-xl flex-shrink-0">{item.label.split(' ')[0]}</span>
                        {sidebarOpen && (
                          <span className="text-sm font-semibold whitespace-nowrap truncate">
                            {item.label.substring(item.label.indexOf(' ') + 1)}
                          </span>
                        )}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              )}
            </li>
            <li>
              <button
                type="button"
                className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-white/80 hover:text-white hover:bg-white/20 transition"
                onClick={() => setOpenMenus((prev) => ({ ...prev, compras: !prev.compras }))}
                title={!sidebarOpen ? groups.compras.label : ''}
              >
                <span className="flex items-center gap-3">
                  <span className="text-xl flex-shrink-0">{groups.compras.label.split(' ')[0]}</span>
                  {sidebarOpen && (
                    <span className="text-sm font-semibold whitespace-nowrap truncate">
                      {groups.compras.label.substring(groups.compras.label.indexOf(' ') + 1)}
                    </span>
                  )}
                </span>
                {sidebarOpen && <span className="text-xs">{openMenus.compras ? '▲' : '▼'}</span>}
              </button>
              {openMenus.compras && (
                <ul className="mt-1 space-y-1 pl-3">
                  {groups.compras.items.map((item) => (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        className={({ isActive }: { isActive: boolean }) =>
                          `flex items-center gap-3 px-3 py-2 rounded-xl transition-all ${
                            isActive
                              ? 'bg-white/30 text-white shadow-lg'
                              : 'text-white/80 hover:text-white hover:bg-white/20'
                          }`
                        }
                        title={!sidebarOpen ? item.label : ''}
                      >
                        <span className="text-xl flex-shrink-0">{item.label.split(' ')[0]}</span>
                        {sidebarOpen && (
                          <span className="text-sm font-semibold whitespace-nowrap truncate">
                            {item.label.substring(item.label.indexOf(' ') + 1)}
                          </span>
                        )}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              )}
            </li>
            <li>
              <button
                type="button"
                className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-white/80 hover:text-white hover:bg-white/20 transition"
                onClick={() => setOpenMenus((prev) => ({ ...prev, config: !prev.config }))}
                title={!sidebarOpen ? groups.config.label : ''}
              >
                <span className="flex items-center gap-3">
                  <span className="text-xl flex-shrink-0">{groups.config.label.split(' ')[0]}</span>
                  {sidebarOpen && (
                    <span className="text-sm font-semibold whitespace-nowrap truncate">
                      {groups.config.label.substring(groups.config.label.indexOf(' ') + 1)}
                    </span>
                  )}
                </span>
                {sidebarOpen && <span className="text-xs">{openMenus.config ? '▲' : '▼'}</span>}
              </button>
              {openMenus.config && (
                <ul className="mt-1 space-y-1 pl-3">
                  {groups.config.items.map((item) => (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        className={({ isActive }: { isActive: boolean }) =>
                          `flex items-center gap-3 px-3 py-2 rounded-xl transition-all ${
                            isActive
                              ? 'bg-white/30 text-white shadow-lg'
                              : 'text-white/80 hover:text-white hover:bg-white/20'
                          }`
                        }
                        title={!sidebarOpen ? item.label : ''}
                      >
                        <span className="text-xl flex-shrink-0">{item.label.split(' ')[0]}</span>
                        {sidebarOpen && (
                          <span className="text-sm font-semibold whitespace-nowrap truncate">
                            {item.label.substring(item.label.indexOf(' ') + 1)}
                          </span>
                        )}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          </ul>
        </nav>

        {/* Footer del Sidebar */}
        <div className="p-4 border-t border-white/20">
          <button
            onClick={handleLogout}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-white/80 hover:text-white hover:bg-white/20 transition ${
              !sidebarOpen ? 'justify-center' : ''
            }`}
            title={!sidebarOpen ? 'Salir' : ''}
          >
            <span className="text-xl flex-shrink-0">🚪</span>
            {sidebarOpen && <span className="text-sm font-semibold">Salir</span>}
          </button>
        </div>
      </aside>

      {/* Contenido Principal */}
      <main
        className="flex-1 transition-all duration-300 min-h-screen w-full"
        style={{ 
          marginLeft: sidebarOpen ? '16rem' : '5rem',
          width: `calc(100% - ${sidebarOpen ? '16rem' : '5rem'})`
        }}
      >
        <div className="h-full min-h-screen overflow-y-auto">
          <div className="max-w-7xl mx-auto px-6 py-8">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}
