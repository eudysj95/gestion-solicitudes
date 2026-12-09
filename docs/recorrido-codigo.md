# Recorrido del código — guía de estudio

Guía para entender **cada archivo** antes de grabar el video y de ir a la entrevista. Orden recomendado: primero el viaje de una petición por el backend, después el frontend. Los números de función/ámbito son más estables que los de línea: buscá por nombre.

Compañeros de lectura: [`api-surface.md`](api-surface.md) (superficie HTTP), [`data-model.md`](data-model.md) (modelo de datos) y [`security-owasp.md`](security-owasp.md) (mitigaciones mapeadas).

## 1. El viaje de una petición (backend) — orden de lectura

| # | Archivo | Qué hace | Qué tenés que poder explicar |
|---|---------|----------|------------------------------|
| 1 | `backend/src/server.js` | Punto de entrada: crea la app y hace `listen` | Por qué `createApp()` es una factory (los tests la usan sin puerto) |
| 2 | `backend/src/config.js` | Lee y exige las variables de entorno | `required()` = fail-fast: sin `DATABASE_URL` la app no arranca |
| 3 | `backend/src/app.js` | **Cadena de middleware completa** | El ORDEN: helmet → cors → json (100kb, sin urlencoded) → rate limit → rutas → estáticos/SPA → errores. Qué aporta cada uno |
| 4 | `backend/src/db.js` | Singleton de PrismaClient | Por qué Prisma = consultas parametrizadas (anti inyección SQL) |
| 5 | `backend/src/routes/auth.routes.js` | Endpoints `/api/auth` | Rate limit propio del login: 10 intentos/15min (fuerza bruta) |
| 6 | `backend/src/routes/admin.routes.js` | **Mapa de rutas público + admin** | Qué es público (alta, tracking) y qué exige sesión; dónde entra `requireRole("ADMIN")` |
| 7 | `backend/src/validators/*.js` | Reglas express-validator por endpoint | Validación EN EL BORDE: el controller nunca ve datos crudos. Email → lowercase. password 8–72 (límite bcrypt) |
| 8 | `backend/src/middleware/validate.js` | Recolecta errores de express-validator → 400 | Por qué `next()` no se llama si hay errores |
| 9 | `backend/src/middleware/auth.js` | `requireAuth` + `requireRole` | JWT de cookie → `jwt.verify` con el secreto → **reconsulta el usuario en BD** (así un usuario desactivado pierde acceso al instante) |
| 10 | `backend/src/controllers/*.js` | Traducen HTTP ↔ service | Patrón `try/catch → next(err)`; `idDeParams` (NaN → 404, no 500); clamps de `page`/`pageSize` |
| 11 | `backend/src/errors.js` | Jerarquía `AppError` → `AuthError`/`NotFoundError`/`ConflictError` | Los services lanzan errores de dominio; el errorHandler los traduce a status |
| 12 | `backend/src/services/auth.service.js` | Login, JWT, `publicUser` | **`DUMMY_HASH`**: timing attack (siempre corre `bcrypt.compare`, haya usuario o no). Cookie httpOnly: el token nunca está en el body |
| 13 | `backend/src/services/solicitud.service.js` | **El corazón del dominio** | Ver sección 3 abajo |
| 14 | `backend/src/services/usuario.service.js` | Alta/listado de agentes | Carrera de emails: check previo + `P2002` → 409 (no 500) |
| 15 | `backend/src/middleware/error.js` | 404 genérico + errorHandler central | En producción: 500 → mensaje genérico, sin `details` ni stack |
| 16 | `backend/prisma/schema.prisma` | Modelo de datos (enums, relaciones, índices) | Por qué `onDelete: SetNull` en asignación y `Cascade` en historial. Índices en los campos filtrados |

## 2. El frontend — orden de lectura

| # | Archivo | Qué hace | Qué tenés que poder explicar |
|---|---------|----------|------------------------------|
| 1 | `frontend/src/main.jsx` | Monta React con sus providers | Orden: BrowserRouter → AuthProvider → App |
| 2 | `frontend/src/api.js` | Cliente fetch único | Rutas relativas `/api` (Netlify proxya → mismo origen → cookies sin CORS); `credentials: "include"`; errores normalizados a `Error(message)` |
| 3 | `frontend/src/auth.jsx` | Contexto de sesión | Al montar llama `/auth/me`: recargar la pestaña **no desloguea** mientras la cookie viva |
| 4 | `frontend/src/App.jsx` | Rutas + `RutaAdmin` | La guardia del frontend es UX; la seguridad real es `requireAuth` del backend (un curl a `/api/admin` sin cookie recibe 401) |
| 5 | `frontend/src/labels.js` | Enums → texto legible | Por qué no se hardcodean strings en cada página |
| 6 | `frontend/src/pages/PublicForm.jsx` | Alta pública | Doble clic deshabilita el botón (evita doble alta) |
| 7 | `frontend/src/pages/TrackPage.jsx` | Consulta por código | URL compartible: `useEffect` reconsulta ante cada cambio de `:codigo` |
| 8 | `frontend/src/pages/LoginPage.jsx` | Login de agentes | El error se muestra sin decir si el email existe |
| 9 | `frontend/src/pages/AdminDashboard.jsx` | Gráficos (recharts) + bandeja | Filtros como query params → **refetch al server**, nunca filtrado en el cliente |
| 10 | `frontend/src/pages/AdminDetail.jsx` | Detalle, historial, cambio de estado | El `TRANSICIONES` local es un espejo para la UX; la autoridad está en el backend |

## 3. Los 5 temas obligatorios (los preguntan sí o sí)

1. **Máquina de estados + auditoría atómica** — `solicitud.service.js`: `TRANSICIONES_VALIDAS` define lo legal; `crearSolicitud` y `cambiarEstado` escriben solicitud e historial en la **misma transacción** (no puede existir cambio sin historial).
2. **Concurrencia entre agentes (compare-and-set)** — `cambiarEstado`: el `updateMany` lleva `where: { id, estado: <leído> }`. Si otro agente cambió primero, `count === 0` → 409 `CONCURRENT_MODIFICATION` en vez de pisar el cambio. Hay un test que cubre la carrera.
3. **Sesión: JWT en cookie httpOnly** — `auth.controller.js` (`cookieOptions`) + `auth.service.js`. Capas CSRF: `SameSite=Lax` + CORS solo con el origin del front + body JSON obligatorio (sin urlencoded). En el video decí explícitamente que no hay token CSRF clásico y por qué estas capas lo reemplazan.
4. **Fuerza bruta y timing** — rate limit 10/15min en login (testeado con 429), 20/15min en el formulario público, 300/15min globales; `DUMMY_HASH` contra enumeración de emails por tiempo de respuesta.
5. **Validación por capas** — validators en el borde → service con reglas de negocio → Prisma con tipos enum + UNIQUE. La UI replica reglas solo para UX, nunca es la autoridad.

## 4. Narración de un ciclo completo (esqueleto para el video)

1. **Alta pública**: `PublicForm` → `POST /api/solicitudes` → validator → `crearSolicitud` (transacción: crear + código `SOL-2026-000001` + historial) → la UI muestra el código.
2. **Consulta**: ciudadano entra a `/seguimiento/SOL-...` → `GET track` → el service devuelve estado + historial **sin datos sensibles** (`historialPublico`).
3. **Panel**: agente se loguea (`login` con bcrypt + cookie httpOnly) → `RutaAdmin` llama `/auth/me` → dashboard pide `stats` y `solicitudes` con filtros.
4. **Gestión**: en el detalle, transición `RECIBIDA → EN_PROCESO` → validator → máquina de estados → updateMany con CAS → historial con autor y comentario → el gráfico del dashboard refleja el cambio.

## 5. Dónde practicar antes del video

- `npm test` en `backend/` (24 tests): la suite es el mapa ejecutable de auth, rate limit, alta, tracking, máquina de estados (incluida la carrera) y permisos.
- Cambiá un `TRANSICIONES_VALIDAS` a mano y mirá cómo el test de la máquina falla — así interiorizás dónde vive la regla.
- `docs/security-owasp.md` es tu guion de seguridad: cada control tiene su archivo y función.