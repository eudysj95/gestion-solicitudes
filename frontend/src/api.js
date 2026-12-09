/**
 * CLIENTE HTTP ÚNICO de la SPA (ninguna página usa fetch directo).
 *
 * - Rutas RELATIVAS (/api/...): en producción Netlify proxya /api/* al
 *   backend de Render, así que el navegador ve un solo origen y las
 *   cookies httpOnly viajan sin CORS.
 * - credentials: "include" → la cookie de sesión se envía/recibe.
 * - Errores: el backend responde { error: { message } }; acá se normaliza
 *   a Error(message) para que las páginas solo hagan catch(err.message).
 */
async function request(path, options = {}) {
  const res = await fetch(`/api${path}`, {
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  if (res.status === 204) return null;

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || "Error inesperado");
  }
  return data;
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: "POST", body }),
  patch: (path, body) => request(path, { method: "PATCH", body }),
};
