/**
 * PANEL ADMINISTRATIVO (ruta "/admin"): gráficos + bandeja de solicitudes.
 * Dos requests en paralelo al montar: /admin/stats (recharts) y
 * /admin/solicitudes. Los filtros (estado, categoría, texto libre) viajan
 * como query params y los resuelve el SERVIDOR — cada cambio dispara un
 * refetch (useEffect sobre `filtros`), nunca se filtra en el cliente.
 */
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { api } from "../api.js";
import {
  ETIQUETAS_CATEGORIA,
  ETIQUETAS_ESTADO,
  ETIQUETAS_PRIORIDAD,
  fechaLegible,
} from "../labels.js";

const COLORES = ["#2563eb", "#f59e0b", "#16a34a", "#dc2626"];

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [filtros, setFiltros] = useState({ estado: "", categoria: "", q: "" });
  const [error, setError] = useState(null);

  useEffect(() => {
    api.get("/admin/stats").then(setStats).catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (filtros.estado) params.set("estado", filtros.estado);
    if (filtros.categoria) params.set("categoria", filtros.categoria);
    if (filtros.q) params.set("q", filtros.q);

    api
      .get(`/admin/solicitudes?${params.toString()}`)
      .then((data) => {
        setItems(data.items);
        setTotal(data.total);
      })
      .catch((err) => setError(err.message));
  }, [filtros]);

  const cambiarFiltro = (campo) => (evento) =>
    setFiltros((actual) => ({ ...actual, [campo]: evento.target.value }));

  return (
    <section>
      <h1>Panel de la mesa de ayuda</h1>
      {error && <p className="error">{error}</p>}

      {stats && (
        <div className="graficos">
          <div className="tarjeta">
            <h3>Solicitudes por estado</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={stats.porEstado.map((r) => ({ ...r, estado: ETIQUETAS_ESTADO[r.estado] }))}>
                <XAxis dataKey="estado" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="total" fill="#2563eb" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="tarjeta">
            <h3>Por categoría</h3>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={stats.porCategoria.map((r) => ({
                    ...r,
                    categoria: ETIQUETAS_CATEGORIA[r.categoria],
                  }))}
                  dataKey="total"
                  nameKey="categoria"
                  outerRadius={80}
                  label
                >
                  {stats.porCategoria.map((_, i) => (
                    <Cell key={i} fill={COLORES[i % COLORES.length]} />
                  ))}
                </Pie>
                <Legend />
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="tarjeta">
            <h3>Solicitudes por mes</h3>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={stats.porMes}>
                <XAxis dataKey="mes" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Line type="monotone" dataKey="total" stroke="#16a34a" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="tarjeta">
        <div className="fila filtros">
          <select value={filtros.estado} onChange={cambiarFiltro("estado")}>
            <option value="">Todos los estados</option>
            {Object.entries(ETIQUETAS_ESTADO).map(([valor, texto]) => (
              <option key={valor} value={valor}>
                {texto}
              </option>
            ))}
          </select>
          <select value={filtros.categoria} onChange={cambiarFiltro("categoria")}>
            <option value="">Todas las categorías</option>
            {Object.entries(ETIQUETAS_CATEGORIA).map(([valor, texto]) => (
              <option key={valor} value={valor}>
                {texto}
              </option>
            ))}
          </select>
          <input
            value={filtros.q}
            onChange={cambiarFiltro("q")}
            placeholder="Buscar por título, código o email"
          />
        </div>

        <p className="subtitulo">{total} solicitudes</p>

        <table className="tabla">
          <thead>
            <tr>
              <th>Código</th>
              <th>Título</th>
              <th>Categoría</th>
              <th>Estado</th>
              <th>Prioridad</th>
              <th>Solicitante</th>
              <th>Creada</th>
            </tr>
          </thead>
          <tbody>
            {items.map((s) => (
              <tr key={s.id}>
                <td>
                  <Link to={`/admin/solicitudes/${s.id}`}>{s.codigo}</Link>
                </td>
                <td>{s.titulo}</td>
                <td>{ETIQUETAS_CATEGORIA[s.categoria]}</td>
                <td>
                  <span className={`badge estado-${s.estado.toLowerCase()}`}>
                    {ETIQUETAS_ESTADO[s.estado]}
                  </span>
                </td>
                <td>{ETIQUETAS_PRIORIDAD[s.prioridad]}</td>
                <td>{s.nombreSolicitante}</td>
                <td>{fechaLegible(s.createdAt)}</td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={7} className="centrado">
                  Sin resultados
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
