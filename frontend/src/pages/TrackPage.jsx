/**
 * PÁGINA PÚBLICA — consulta por código (rutas "/seguimiento" y
 * "/seguimiento/:codigo"). La URL es compartible: el useEffect reconsulta
 * cada vez que cambia :codigo. La API pública devuelve solo lo necesario
 * (sin emails ni descripción) — ver historialPublico en el service.
 */
import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { api } from "../api.js";
import { ETIQUETAS_CATEGORIA, ETIQUETAS_ESTADO, ETIQUETAS_PRIORIDAD, fechaLegible } from "../labels.js";

export default function TrackPage() {
  const { codigo } = useParams();
  const navigate = useNavigate();
  const [input, setInput] = useState(codigo || "");
  const [solicitud, setSolicitud] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!codigo) {
      setSolicitud(null);
      return;
    }
    api
      .get(`/solicitudes/track/${encodeURIComponent(codigo)}`)
      .then(setSolicitud)
      .catch((err) => {
        setSolicitud(null);
        setError(err.message);
      });
  }, [codigo]);

  const consultar = (evento) => {
    evento.preventDefault();
    setError(null);
    const codigoLimpio = input.trim();
    if (codigoLimpio) navigate(`/seguimiento/${encodeURIComponent(codigoLimpio)}`);
  };

  return (
    <section className="tarjeta">
      <h1>Consultar estado</h1>
      <form onSubmit={consultar} className="formulario fila">
        <label>
          Código de seguimiento
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="SOL-2026-000123"
            required
          />
        </label>
        <button className="boton" type="submit">
          Buscar
        </button>
      </form>

      {error && <p className="error">{error}</p>}

      {solicitud && (
        <div className="detalle-publico">
          <h2>
            {solicitud.codigo} — {solicitud.titulo}
          </h2>
          <p>
            Estado actual: <strong>{ETIQUETAS_ESTADO[solicitud.estado]}</strong> ·{" "}
            {ETIQUETAS_CATEGORIA[solicitud.categoria]} · Prioridad{" "}
            {ETIQUETAS_PRIORIDAD[solicitud.prioridad]}
          </p>
          <p>Registrada el {fechaLegible(solicitud.createdAt)}</p>

          <h3>Historial</h3>
          <ol className="timeline">
            {solicitud.historial.map((item, i) => (
              <li key={i}>
                <span className="fecha">{fechaLegible(item.createdAt)}</span>
                {item.estadoAnterior
                  ? `${ETIQUETAS_ESTADO[item.estadoAnterior]} → ${ETIQUETAS_ESTADO[item.estadoNuevo]}`
                  : `Creación — ${ETIQUETAS_ESTADO[item.estadoNuevo]}`}
              </li>
            ))}
          </ol>

          <Link className="enlace" to="/seguimiento">
            Consultar otro código
          </Link>
        </div>
      )}
    </section>
  );
}
