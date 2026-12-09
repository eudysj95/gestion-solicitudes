# Sistema de Gestión de Solicitudes — Mesa de Ayuda

Aplicación web para **registrar y gestionar solicitudes** de soporte de TI: el público alta su pedido y recibe un código de seguimiento (`SOL-2026-000123`); los agentes gestionan estados desde un panel con dashboard.

API desacoplada: **Express + Prisma + PostgreSQL** (backend) y **React + Vite** (frontend).

## Puesta en marcha

Requisitos: Node.js 20+, npm y PostgreSQL (local, contenedor o un servicio en la nube).

1. **Base de datos** — crea un esquema `solicitudes`. Con Docker:

   ```bash
   docker compose up -d db
   ```

2. **Backend**:

   ```bash
   cd backend
   npm install
   cp .env.example .env      # completar DATABASE_URL y JWT_SECRET
   npx prisma migrate deploy # aplica las migraciones
   npm run seed              # crea los usuarios de prueba
   npm run dev               # API en http://localhost:4000
   ```

3. **Frontend**:

   ```bash
   cd frontend
   npm install
   npm run dev               # UI en http://localhost:5173 (proxy a /api)
   ```

### Credenciales de prueba

| Rol | Email | Contraseña |
|-----|-------|------------|
| ADMIN | `admin@solicitudes.local` | `Admin123!` |
| AGENTE | `agente@solicitudes.local` | `Admin123!` |

La contraseña del seed puede cambiarse con la variable `SEED_ADMIN_PASSWORD`. **Cambiarlas antes de cualquier despliegue real.**

## Pruebas

```bash
cd backend
npm test
```

22 tests (Vitest + Supertest): autenticación, rate limit, alta pública, consulta por tracking, máquina de estados (incluida la carrera entre agentes) y permisos por rol. La BD está mockeada: los tests corren sin base de datos.

## Decisiones técnicas

| Área | Decisión | Por qué |
|------|----------|---------|
| Arquitectura | Por capas: `routes → controllers → services → Prisma` | Separación de responsabilidades en una API desacoplada (equivalente a MVC sin vistas del lado servidor). Ver `docs/data-model.md`. |
| Auth | JWT en cookie `httpOnly` + bcrypt | El token no es legible por JavaScript (mitiga robo por XSS). Nunca se usa `localStorage`. |
| Validación | `express-validator` en el borde + reglas de negocio en el service | La UI puede fallar o ser manipulada; el backend no confía en el cliente. |
| Acceso a datos | Prisma (consultas parametrizadas) | Elimina inyección SQL por construcción. |
| Base de datos | PostgreSQL | El reto permite MySQL/PostgreSQL; Render y Neon (sugeridos en los entregables) gestionan Postgres como servicio administrado. El schema no usa tipos específicos de MySQL, así que la migración fue trivial. |
| Código de seguimiento | `SOL-{año}-{id:06d}`, asignado en la transacción del alta | Deriva de la clave primaria: sin estado extra ni duplicados posibles. Tradeoff: el correlativo es global, no anual. |
| Estados | Máquina explícita + historial en la misma transacción | Cada cambio queda auditado (autor, fecha, de→a) y no puede quedar estado sin historial. Transiciones con compare-and-set para evitar carreras entre agentes. |
| TypeScript | A propósito, JavaScript | Equilibrio entre simplicidad y velocidad de desarrollo para el plazo del reto. Se documenta como decisión consciente; el modelo de datos y la validación en runtime cubren parte de lo que daría el tipado estático. |
| Gráficos | `recharts` | Para el dashboard de solicitudes por estado/categoría/mes. |

La lista completa de mitigaciones OWASP está en [`docs/security-owasp.md`](docs/security-owasp.md), el modelo de datos en [`docs/data-model.md`](docs/data-model.md) y la superficie de la API en [`docs/api-surface.md`](docs/api-surface.md). Para recorrer el código archivo por archivo (guía de estudio), ver [`docs/recorrido-codigo.md`](docs/recorrido-codigo.md).

## Estructura

```text
backend/
  prisma/          schema, migraciones y seed
  src/
    routes/        montaje de endpoints
    controllers/   entrada/salida HTTP
    services/      reglas de negocio (estados, códigos, auth)
    middleware/    auth, validación, errores
    validators/    reglas express-validator
  tests/           suite Vitest + Supertest
frontend/
  src/pages/       formulario público, tracking, login, panel admin
  src/             api.js (fetch), auth.jsx (contexto), labels.js
docs/              modelo de datos, API, seguridad OWASP
```

## Despliegue

- **Frontend**: https://gestion-solicitudes-233.netlify.app (Netlify). Build desde `netlify.toml` (`base = frontend`); `/api/*` se proxya al backend con status 200 (mismo origen para el navegador → las cookies `httpOnly` viajan sin CORS) y fallback SPA para React Router.
- **Backend**: https://solicitudes-api-4i3x.onrender.com (Render, Virginia). Build `npm install && npx prisma generate && npx prisma migrate deploy && npm run seed` (el seed es idempotente), start `npm start`. Variables: las de `.env.example` más `NODE_ENV=production`. Plan free: el servicio se suspende a los 15 min sin tráfico y el Postgres expira a los 30 días.
- La app sirve el build del frontend desde Express en producción (SPA fallback), por lo que también puede desplegarse como una sola unidad.

## Mejoras futuras

- Correlativo anual del código de seguimiento (tabla de contadores).
- Soft delete / archivado de solicitudes con rol ADMIN.
- Notificaciones por email al cambiar de estado.
- Filtros por fecha y exportación CSV.
- Controles de páginas en la bandeja admin (filtros, búsqueda y paginación ya se resuelven en el server — `page`/`pageSize` con tope de 100 —; falta la UI de navegación entre páginas).
- Refresh token y rotación de sesión.
- Tests end-to-end con base de datos real (Testcontainers).
