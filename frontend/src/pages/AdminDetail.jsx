/**
 * DETALLE DE SOLICITUD (ruta "/admin/solicitudes/:id"): historial,
 * asignación de agente y cambio de estado.
 *
 * El mapa TRANSICIONES de abajo es un ESPEJO del backend (solo UX: el
 * select ofrece únicamente los estados legales para el estado actual).
 * La autoridad es TRANSICIONES_VALIDAS en solicitud.service.js — una
 * petición armada a mano que viole la máquina recibe 409 del servidor.
 */
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api.js";
import {
  ETIQUETAS_CATEGORIA,
  ETIQUETAS_ESTADO,
  ETIQUETAS_PRIORIDAD,
  fechaLegible,
} from "../labels.js";

const TRANSICIONES = {
  RECIBIDA: ["EN_PROCESO", "RECHAZADA"],
  EN_PROCESO: ["RESUELTA", "RECHAZADA"],
  RESUELTA: [],
  RECHAZADA: [],
};

export default function AdminDetail() {
  const { id } = useParams();
  const [solicitud, setSolicitud] = useState(null);
  const [usuarios, setUsuarios] = useState([]);
  const [error, setError] = useState(null);
  const [estadoNuevo, setEstadoNuevo] = useState("");
  const [comentario, setComentario] = useState("");

  const cargar = () => {
    api
      .get(`/admin/solicitudes/${id}`)
      .then(setSolicitud)
      .catch((err) => setError(err.message));
  };

  useEffect(() => {
    cargar();
    api.get("/admin/usuarios").then((d) => setUsuarios(d.items)).catch(() => {});
  }, [id]);

  const cambiarEstado = async (evento) => {
    evento.preventDefault();
    setError(null);
    try {
      const actualizada = await api.patch(`/admin/solicitudes/${id}/estado`, {
        estadoNuevo,
        comentario: comentario || undefined,
      });
      setSolicitud(actualizada);
      setEstadoNuevo("");
      setComentario("");
    } catch (err) {
      setError(err.message);
    }
  };

  const asignar = async (evento) => {
    const valor = evento.target.value;
    setError(null);
    try {
      const actualizada = await api.patch(`/admin/solicitudes/${id}/asignacion`, {
        usuarioAsignadoId: valor ? Number(valor) : null,
      });
      setSolicitud(actualizada);
    } catch (err) {
      setError(err.message);
    }
  };

  if (!solicitud) {
    return (
      <section className="tarjeta">
        {error ? <p className="error">{error}</p> : <p>Cargando…</p>}
      </section>
    );
  }

  const permitidas = TRANSICIONES[solicitud.estado] || [];

  return (
    <section>
      <Link className="enlace" to="/admin">
        ← Volver al panel
      </Link>

      <div className="tarjeta">
        <h1>
          {solicitud.codigo} — {solicitud.titulo}
        </h1>
        <p>
          <span className={`badge estado-${solicitud.estado.toLowerCase()}`}>
            {ETIQUETAS_ESTADO[solicitud.estado]}
          </span>{" "}
          · {ETIQUETAS_CATEGORIA[solicitud.categoria]} · Prioridad{" "}
          {ETIQUETAS_PRIORIDAD[solicitud.prioridad]}
        </p>
        <p>{solicitud.descripcion}</p>
        <p className="subtitulo">
          Solicitante: {solicitud.nombreSolicitante} ({solicitud.emailSolicitante}) · Creada el{" "}
          {fechaLegible(solicitud.createdAt)}
        </p>

        <label>
          Asignada a
          <select
            value={solicitud.usuarioAsignado?.id || ""}
            onChange={asignar}
          >
            <option value="">Sin asignar</option>
            {usuarios.map((u) => (
              <option key={u.id} value={u.id}>
                {u.nombre}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="tarjeta">
        <h2>Historial</h2>
        <ol className="timeline">
          {solicitud.historial.map((h) => (
            <li key={h.id}>
              <span className="fecha">{fechaLegible(h.createdAt)}</span>
              {h.estadoAnterior
                ? `${ETIQUETAS_ESTADO[h.estadoAnterior]} → ${ETIQUETAS_ESTADO[h.estadoNuevo]}`
                : `Creación — ${ETIQUETAS_ESTADO[h.estadoNuevo]}`}
              {h.usuario ? ` · por ${h.usuario.nombre}` : " · por el sistema"}
              {h.comentario ? ` — ${h.comentario}` : ""}
            </li>
          ))}
        </ol>
      </div>

      <div className="tarjeta">
        <h2>Cambiar estado</h2>
        {permitidas.length === 0 ? (
          <p>La solicitud está en estado final y no admite más cambios.</p>
        ) : (
          <form onSubmit={cambiarEstado} className="formulario">
            <div className="fila">
              <label>
                Nuevo estado
                <select value={estadoNuevo} onChange={(e) => setEstadoNuevo(e.target.value)} required>
                  <option value="">Elegir…</option>
                  {permitidas.map((e) => (
                    <option key={e} value={e}>
                      {ETIQUETAS_ESTADO[e]}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Comentario (opcional)
                <input
                  value={comentario}
                  onChange={(e) => setComentario(e.target.value)}
                  maxLength={500}
                />
              </label>
            </div>
            {error && <p className="error">{error}</p>}
            <button className="boton" type="submit">
              Aplicar cambio
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
