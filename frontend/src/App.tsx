import { Navigate, Route, Routes } from 'react-router-dom';
import RequireAuth from './components/RequireAuth';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import VentasPage from './pages/VentasPage';
import InventarioPage from './pages/InventarioPage';
import KardexPage from './pages/KardexPage';
import ProductosPage from './pages/ProductosPage';
import ClientesPage from './pages/ClientesPage';
import CajaPage from './pages/CajaPage';
import ReportesPage from './pages/ReportesPage';
import ProveedoresPage from './pages/ProveedoresPage';
import ComprasPage from './pages/ComprasPage';
import ConfiguracionPage from './pages/ConfiguracionPage';
import AuditoriaPage from './pages/AuditoriaPage';
import CategoriasPage from './pages/CategoriasPage';
import ApiPage from './pages/ApiPage';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          <Route index element={<DashboardPage />} />
          <Route path="/ventas" element={<VentasPage />} />
          <Route path="/productos" element={<ProductosPage />} />
          <Route path="/inventario" element={<InventarioPage />} />
          <Route path="/kardex" element={<KardexPage />} />
          <Route path="/clientes" element={<ClientesPage />} />
          <Route path="/reportes" element={<ReportesPage />} />
          <Route path="/caja" element={<CajaPage />} />
          <Route path="/proveedores" element={<ProveedoresPage />} />
          <Route path="/compras" element={<ComprasPage />} />
          <Route path="/configuracion" element={<ConfiguracionPage />} />
          <Route path="/auditoria" element={<AuditoriaPage />} />
          <Route path="/categorias" element={<CategoriasPage />} />
          <Route path="/api" element={<ApiPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
