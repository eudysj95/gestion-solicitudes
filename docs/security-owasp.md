# Plan de seguridad — mitigaciones OWASP Top 10 (2021)

El reto pide: "En el video y en la entrevista técnica posterior se solicitará explicar cómo se mitiga cada una de estas amenazas en el código entregado."

Prioridad de evaluación #1. Este documento mapea cada riesgo del OWASP Top 10 con la mitigación concreta y DÓNDE está en el código.

| # | Riesgo | Mitigación en nuestro código | Dónde |
|---|--------|------------------------------|-------|
| A01 | Broken Access Control | Rutas `/api/admin/*` protegidas por middleware de sesión (JWT) + verificación de rol (`ADMIN` para crear usuarios). El recurso solo se modifica por `id` tras pasar el guard. Sin datos por ID de usuario en rutas públicas. | `src/middleware/auth.js` (`requireAuth`, `requireRole`), montaje en `src/routes/admin.routes.js` |
| A02 | Cryptographic Failures | Contraseñas con bcrypt (hash + salt, cost 10). JWT firmado con secreto de entorno. Cookie `httpOnly` + `sameSite=lax` + `secure` en producción: el token es inaccesible para JavaScript (no roba XSS). HTTPS obligatorio en el deploy. Ninguna contraseña aparece en logs ni respuestas. | `src/services/auth.service.js`, `src/controllers/auth.controller.js` (cookie), `README.md` (HTTPS) |
| A03 | Injection | Todo acceso a datos vía Prisma (consultas parametrizadas, nunca string interpolation). Entradas validadas y normalizadas con express-validator ANTES de llegar al service (título, email, enums, longitud). Ningún `$queryRaw` con input de usuario. | `src/validators/auth.validators.js`, `src/validators/solicitud.validators.js`, `src/validators/usuario.validators.js`, `prisma/schema.prisma` |
| A04 | Insecure Design | Máquina de estados explícita: solo transiciones válidas (`RECIBIDA → EN_PROCESO \| RECHAZADA`, `EN_PROCESO → RESUELTA \| RECHAZADA`) validada en el service, no solo en la UI. Rate limit en login y alta pública (fuerza bruta / spam). El tracking público no expone datos internos del agente. | `src/services/solicitud.service.js`, `src/routes/auth.routes.js` y `src/routes/admin.routes.js` (rate limit), `docs/data-model.md` |
| A05 | Security Misconfiguration | `helmet` (headers HTTP seguros). CORS restringido al origen del frontend por variable de entorno. En producción no se filtran stack traces (error handler genérico + log). `.env` fuera de git; existe `.env.example` sin secretos. | `src/app.js`, `src/middleware/error.js`, `.gitignore`, `backend/.env.example` |
| A06 | Vulnerable and Outdated Components | Dependencias fijadas por lockfile (`package-lock.json` commiteado). `npm audit` como paso de verificación. Lista corta de dependencias solo con propósito claro (cada una explicable). | `package.json`, `package-lock.json` |
| A07 | Identification and Authentication Failures | Login con rate limit (10 intentos / 15 min por IP) que responde igual exista o no el email (no enumera usuarios). bcrypt contra rainbow tables / fuerza bruta (comparación contra hash dummy cuando el usuario no existe: sin timing side-channel). Sesión con expiración (JWT `expiresIn: 8h`). Logout borra la cookie. Cuentas desactivables (`activo=false`) sin borrar auditoría. | `src/routes/auth.routes.js`, `src/services/auth.service.js` |
| A08 | Software and Data Integrity Failures | JWT firmado (HMAC-SHA256): si se altera el payload, la verificación falla. Cambio de estado + historial en UNA transacción Prisma (`$transaction`) → integridad: no puede quedar un estado sin su auditoría. Validación server-side de enums (nunca confiar en el cliente). | `src/services/auth.service.js`, `src/services/solicitud.service.js` (`$transaction`) |
| A09 | Security Logging and Monitoring Failures | `historial_estados` es la auditoría del dominio: quién cambió qué, cuándo y de→a (retención indefinida). Errores logueados en servidor con contexto sin datos sensibles (sin contraseñas ni tokens). | `prisma/schema.prisma` (`historial_estados`), `src/middleware/error.js` |
| A10 | Server-Side Request Forgery (SSRF) | No aplica en este diseño: el backend NO hace peticiones a URLs provistas por el usuario (no hay webhooks, importación de imágenes por URL ni scrapers). Se deja constado para la entrevista: "la superficie de SSRF es inexistente porque no hay fetch saliente con input del usuario". | — (decisión de diseño, `docs/api-surface.md`) |

## Defensas transversales

1. **Principio de mínimo privilegio**: el token solo lleva `id`, `rol`. La autorización se resuelve contra BD en cada request sensible (middleware).
2. **Validación en el borde** (express-validator) + **reglas de negocio en el service** (máquina de estados). La UI puede fallar; el backend no confía en ella.
3. **Secretos solo en entorno**: `JWT_SECRET`, `DATABASE_URL`. `.env.example` documenta nombres, no valores.
4. **Cookies httpOnly**: mitigation clave para la entrevista — "¿por qué no localStorage? Porque JavaScript (XSS) no puede leer el token".

## Soundbites para el video / entrevista

- "Valido en express-validator en el borde y aplico las reglas de negocio en el service: la capa de presentación nunca es la que decide."
- "El cambio de estado y su auditoría se escriben en la misma transacción: o se persisten los dos o ninguno."
- "El JWT vive en cookie httpOnly: aunque haya XSS, el token no es legible desde el JS de la página."
- "Rate limit y respuesta idéntica exista o no el email: mitigo fuerza bruta y evito enumeración de usuarios."
- "Prisma parametriza las consultas: no existe inyección SQL por construcción."
- "SSRF no aplica: el backend no hace peticiones salientes con input del usuario."

## Versión con imágenes — los9 casos de la sección4

Cada lámina lleva: la cita del requisito, el riesgo explicado en lenguaje simple, cómo se mitiga en este proyecto y **el código que lo prueba**. Los archivos están en [`imagenes/`](imagenes/).

![Resumen de los9 casos](imagenes/seguridad-00-resumen.png)

**1 · Inyección SQL**

![Inyección SQL](imagenes/seguridad-01-inyeccion-sql.png)

**2 · XSS**

![XSS](imagenes/seguridad-02-xss.png)

**3 · CSRF**

![CSRF](imagenes/seguridad-03-csrf.png)

**4 · Control de acceso**

![Control de acceso](imagenes/seguridad-04-control-acceso.png)

**5 · Gestión de credenciales**

![Credenciales](imagenes/seguridad-05-credenciales.png)

**6 · Sesión y tokens**

![Sesión y tokens](imagenes/seguridad-06-sesion-tokens.png)

**7 · Fuerza bruta**

![Fuerza bruta](imagenes/seguridad-07-fuerza-bruta.png)

**8 · Gestión de secretos**

![Secretos](imagenes/seguridad-08-secretos.png)

**9 · Exposición de información**

![Exposición de información](imagenes/seguridad-09-exposicion-info.png)
