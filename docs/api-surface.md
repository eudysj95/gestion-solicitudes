# Superficie de API — Sistema de Gestión de Solicitudes

Base: `/api`. API desacoplada (Express sirve JSON; React consume). Autenticación por JWT en cookie `httpOnly`.

Formato de error (todas las respuestas fallidas):

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Texto legible", "details": [] } }
```

Códigos usados: `200` OK · `201` Created · `204` No Content · `400` validación · `401` sin sesión · `403` rol insuficiente · `404` no existe · `409` transición ilegal · `429` rate limit · `500` error interno.

## Autenticación (pública)

| Método | Ruta | Body / Params | Respuesta |
|--------|------|---------------|-----------|
| POST | `/auth/login` | `{ email, password }` | `200 { user: { id, email, nombre, rol } }` + cookie `token` (httpOnly) · `401` credenciales inválidas · `429` rate limit |
| POST | `/auth/logout` | — | `204` + limpia cookie |
| GET | `/auth/me` | cookie | `200 { user }` · `401` sin sesión válida |

Notas: mismo mensaje de error exista o no el email (no se revela quién está registrado). El JWT nunca viaja en el body ni en localStorage.

## Solicitudes — público

| Método | Ruta | Body / Params | Respuesta |
|--------|------|---------------|-----------|
| POST | `/solicitudes` | `{ titulo, descripcion, categoria, prioridad?, nombreSolicitante, emailSolicitante }` | `201 { codigo, estado, createdAt }` · `400` validación · `429` rate limit |
| GET | `/solicitudes/track/:codigo` | `codigo` = `SOL-2026-000123` | `200 { codigo, titulo, categoria, estado, prioridad, createdAt, historial: [{ estadoAnterior, estadoNuevo, createdAt }] }` · `404` |

Notas:
- El alta es anónima: el sistema crea la solicitud en `RECIBIDA` y una fila de historial con `estadoAnterior = null` (autor `null` = sistema).
- La consulta por tracking muestra el historial SIN datos internos del agente (solo estado/fecha) — es información pública del solicitante.
- `categoria` ∈ `ACCESO_USUARIOS|HARDWARE|SOFTWARE|RED_INTERNET|IMPRESORAS`; `prioridad` ∈ `BAJA|MEDIA|ALTA` (default `MEDIA`).

## Panel admin (requiere sesión)

Todas exigen cookie válida; `401` sin sesión.

| Método | Ruta | Body / Params | Respuesta |
|--------|------|---------------|-----------|
| GET | `/admin/solicitudes` | query `estado`, `categoria`, `q`, `page`, `pageSize` | `200 { items, total, page, pageSize }` (orden: `createdAt` desc) |
| GET | `/admin/solicitudes/:id` | — | `200` solicitud completa + `historial[]` (con autor y comentario) · `404` |
| PATCH | `/admin/solicitudes/:id/estado` | `{ estadoNuevo, comentario? }` | `200` solicitud actualizada · `404` · `409` transición ilegal |
| PATCH | `/admin/solicitudes/:id/asignacion` | `{ usuarioAsignadoId }` | `200` · `404` |
| GET | `/admin/stats` | — | `200 { porEstado, porCategoria, porMes }` (alimenta recharts) |
| GET | `/admin/usuarios` | — | `200 { items }` (para el combo de asignación) |
| POST | `/admin/usuarios` | `{ email, password, nombre, rol }` | `201` · `400` · `409` email ya registrado — solo rol `ADMIN` (`403` para `AGENTE`) |

Notas:
- Transiciones válidas (se valida en el service): `RECIBIDA → EN_PROCESO | RECHAZADA`, `EN_PROCESO → RESUELTA | RECHAZADA`. Cualquier otra → `409`.
- Cambiar estado y escribir el historial ocurre en UNA transacción de BD (o todo o nada).
- `q` busca en `titulo`, `codigo` y `email_solicitante`.

## DTOs de respuesta (formas estables)

```text
SolicitudResumen: { id, codigo, titulo, categoria, estado, prioridad, nombreSolicitante, emailSolicitante, usuarioAsignado: { id, nombre } | null, createdAt, updatedAt }
SolicitudDetalle: SolicitudResumen + { descripcion, historial: HistorialItem[] }
HistorialItem:    { id, estadoAnterior | null, estadoNuevo, comentario | null, usuario: { id, nombre } | null, createdAt }
User:             { id, email, nombre, rol, activo, createdAt }
Stats:            { porEstado: [{ estado, total }], porCategoria: [{ categoria, total }], porMes: [{ mes, total }] }
```

## Rutas servidas por Express fuera de `/api`

- `GET /api/health` → `200 { status: "ok" }` (para probes del deploy).
- En producción, Express sirve el build de React (`dist/`) con SPA fallback; en desarrollo, Vite proxy a `/api`.
