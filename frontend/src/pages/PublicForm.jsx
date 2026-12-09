/**
 * PÁGINA PÚBLICA — alta de solicitudes (ruta "/", sin autenticación).
 * Flujo: submit → POST /api/solicitudes → se muestra el código de
 * seguimiento (SOL-YYYY-NNNNNN) con enlace a su consulta de estado.
 * El botón de envío se deshabilita mientras hay un request en curso
 * (evita doble alta por doble clic).
 */
import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { ETIQUETAS_CATEGORIA, ETIQUETAS_PRIORIDAD, fechaLegible } from "../labels.js";

const VACIO = {
  titulo: "",
  descripcion: "",
  categoria: "HARDWARE",
  prioridad: "MEDIA",
  nombreSolicitante: "",
  emailSolicitante: "",
};

export default function PublicForm() {
  const [form, setForm] = useState(VACIO);
  const [error, setError] = useState(null);
  const [creada, setCreada] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const cambiar = (campo) => (evento) =>
    setForm((actual) => ({ ...actual, [campo]: evento.target.value }));

  const enviar = async (evento) => {
    evento.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      const resultado = await api.post("/solicitudes", form);
      setCreada(resultado);
      setForm(VACIO);
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  };

  if (creada) {
    return (
      <section className="tarjeta centrado">
        <h1>Solicitud registrada</h1>
        <p>
          Tu código de seguimiento es <strong className="codigo">{creada.codigo}</strong>
        </p>
        <p>Estado actual: {creada.estado} · Registrada el {fechaLegible(creada.createdAt)}</p>
        <Link className="boton" to={`/seguimiento/${creada.codigo}`}>
          Consultar estado
        </Link>
        <button className="enlace" onClick={() => setCreada(null)}>
          Registrar otra solicitud
        </button>
      </section>
    );
  }

  return (
    <section className="tarjeta">
      <h1>Registrar una solicitud</h1>
      <p className="subtitulo">
        Completa el formulario y recibirás un código para seguir el estado de tu pedido.
      </p>

      <form onSubmit={enviar} className="formulario">
        <label>
          Título
          <input value={form.titulo} onChange={cambiar("titulo")} required minLength={3} maxLength={120} />
        </label>

        <label>
          Descripción
          <textarea
            value={form.descripcion}
            onChange={cambiar("descripcion")}
            required
            minLength={5}
            maxLength={2000}
            rows={4}
          />
        </label>

        <div className="fila">
          <label>
            Categoría
            <select value={form.categoria} onChange={cambiar("categoria")}>
              {Object.entries(ETIQUETAS_CATEGORIA).map(([valor, texto]) => (
                <option key={valor} value={valor}>
                  {texto}
                </option>
              ))}
            </select>
          </label>

          <label>
            Prioridad
            <select value={form.prioridad} onChange={cambiar("prioridad")}>
              {Object.entries(ETIQUETAS_PRIORIDAD).map(([valor, texto]) => (
                <option key={valor} value={valor}>
                  {texto}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="fila">
          <label>
            Nombre
            <input
              value={form.nombreSolicitante}
              onChange={cambiar("nombreSolicitante")}
              required
              minLength={2}
              maxLength={120}
            />
          </label>

          <label>
            Email
            <input
              type="email"
              value={form.emailSolicitante}
              onChange={cambiar("emailSolicitante")}
              required
            />
          </label>
        </div>

        {error && <p className="error">{error}</p>}

        <button className="boton" type="submit" disabled={enviando}>
          {enviando ? "Enviando…" : "Enviar solicitud"}
        </button>
      </form>
    </section>
  );
}
