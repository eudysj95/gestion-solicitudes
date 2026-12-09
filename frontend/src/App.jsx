/**
 * ARBOL DE RUTAS (React Router) + guardia de rutas admin.
 *
 * RutaAdmin es la barrera del FRONTEND: mientras /auth/me responda
 * "cargando" no decide nada; sin usuario redirige a /login. Es comodidad
 * de UX — la seguridad real la pone el backend (requireAuth responde 401
 * a cualquier llamada directa a /api/admin sin sesión).
 */
import { Routes, Route, Link, Navigate } from "react-router-dom";
import { useAuth } from "./auth.jsx";
import PublicForm from "./pages/PublicForm.jsx";
import TrackPage from "./pages/TrackPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import AdminDetail from "./pages/AdminDetail.jsx";

function RutaAdmin({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="centrado">Cargando…</p>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  const { user, logout } = useAuth();

  return (
    <div className="app">
      <header className="barra">
        <Link to="/" className="marca">
          Mesa de Ayuda · Gestión de Solicitudes
        </Link>
        <nav>
          <Link to="/">Nueva solicitud</Link>
          <Link to="/seguimiento">Consultar estado</Link>
          {user ? (
            <>
              <Link to="/admin">Panel</Link>
              <button className="enlace" onClick={logout}>
                Salir ({user.nombre})
              </button>
            </>
          ) : (
            <Link to="/login">Acceso agentes</Link>
          )}
        </nav>
      </header>

      <main>
        <Routes>
          <Route path="/" element={<PublicForm />} />
          <Route path="/seguimiento" element={<TrackPage />} />
          <Route path="/seguimiento/:codigo" element={<TrackPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/admin"
            element={
              <RutaAdmin>
                <AdminDashboard />
              </RutaAdmin>
            }
          />
          <Route
            path="/admin/solicitudes/:id"
            element={
              <RutaAdmin>
                <AdminDetail />
              </RutaAdmin>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
