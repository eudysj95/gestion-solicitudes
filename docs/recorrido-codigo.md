# Recorrido del código — guía de estudio (en lenguaje simple)

Esta guía explica el proyecto **sin jerga técnica** a propósito: primero la idea, después el nombre técnico. Así puedes entenderlo, explicarlo en el video y, si en la entrevista suena una palabra rara, tenerla mapeada.

Compañeros de lectura (más técnicos, para consulta): [`api-surface.md`](api-surface.md), [`data-model.md`](data-model.md), [`security-owasp.md`](security-owasp.md).

---

## 1. El proyecto en 5 frases

1. Cualquier persona entra a la web y registra un pedido de soporte (impresora rota, acceso bloqueado, etc.).
2. Al enviarlo recibe un código tipo `SOL-2026-000001` para consultar el estado después, **sin crear cuenta**.
3. Los agentes de la mesa de ayuda se loguean y ven un panel con gráficos y la lista de pedidos.
4. Cada pedido pasa por estados (Recibida → En proceso → Resuelta o Rechazada) y **cada cambio queda anotado**: quién lo hizo, cuándo y un comentario.
5. Hay dos piezas: la **API** (el cerebro, en Render) y la **web** (la cara, en Netlify); hablan por HTTP y todo queda en una base de datos PostgreSQL.

---

## 2. La historia de una solicitud (de la pantalla a la base de datos)

Este es el recorrido que puedes narrar en el video. Cada paso dice **qué pasa** y **en qué archivo vive**.

**Paso 1 — El formulario** (`frontend/src/pages/PublicForm.jsx`)
La persona llena título, descripción, categoría, prioridad, nombre y email, y le pega a un botón. Mientras el pedido viaja, el botón queda deshabilitado (evita doble envío).

**Paso 2 — El control en la puerta** (`backend/src/validators/`, activado desde `app.js`)
Antes de que el pedido entre de verdad, se revisa en la entrada: que el título tenga sentido, que el email sea un email, que la categoría exista. Si algo está mal, se devuelve el papel con el error (400) y el pedido **no llega nunca** al despacho.

**Paso 3 — El recepcionista** (`backend/src/controllers/solicitud.controller.js`)
No decide nada: recibe la petición, le quita los adornos (por ejemplo, convierte el `id` que viene en la URL a número) y le pasa el trabajo al experto.

**Paso 4 — El experto con el reglamento** (`backend/src/services/solicitud.service.js`, **el archivo más importante del backend**)
Aquí viven las reglas de negocio:
- se crea el pedido **y** su código de seguimiento **y** su primera anotación de historial **juntos, en una sola transacción**. Analogía: una transferencia bancaria — o se hacen las dos cosas o no se hace ninguna. Nunca queda un pedido sin historial.

**Paso 5 — El archivero** (`backend/src/db.js` + `backend/prisma/schema.prisma`)
Prisma es el bibliotecario: escribe y lee fichas en PostgreSQL **sin dejar que nadie meta instrucciones raras en las consultas**. Lo que tú escribas en un campo entra en un "casillero", nunca se pega al texto de la consulta. Por eso no hay forma de inyección SQL.

**Y después, el lado de los agentes** (`LoginPage.jsx` → `auth.jsx` → `AdminDashboard.jsx`)
El agente se loguea → el servidor le entrega una **credencial guardada en una cookie especial** → la web la usa para pedir sus datos → el panel pide los gráficos y la lista. Si alguien intenta entrar a `/api/admin` sin credencial, el vigilante responde 401.

---

## 3. Archivos — quién es quién (en criollo)

### Backend (el cerebro)

| Archivo | Su rol | Qué debes explicar |
|---------|--------|--------------|
| `server.js` | Prende las luces | El único archivo que abre el puerto de escucha |
| `config.js` | La lista de llaves | Exige las variables de entorno; sin ellas la app ni arranca (mejor fallar al principio que a mitad del camino) |
| `app.js` | **El plano del edificio** | El orden de las puertas por las que pasa cada petición: seguridad primero (helmet, CORS), después límites, después rutas, y al final los errores |
| `db.js` | El teléfono al archivero | Una sola conexión a Prisma para toda la app |
| `routes/` | El letrero de direcciones | Qué URL va a qué cuarto, y con qué permisos (¿público, con sesión, solo ADMIN?) |
| `validators/` | El control en la puerta | Las reglas de cada formulario, antes de tocar nada |
| `middleware/auth.js` | El vigilante con lista de invitados | Revisa la credencial **y** vuelve a mirar en la base: si desactivaron al usuario, pierde el acceso al instante, aunque su credencial aún no haya vencido |
| `middleware/error.js` | El comunicado oficial | Si algo explota, en producción se responde "error interno" sin detallar nada (los detalles solo en desarrollo) |
| `controllers/` | Recepcionistas | Traducen HTTP y delegan; no deciden reglas de negocio |
| `services/auth.service.js` | El proceso de credenciales | bcrypt para contraseñas, JWT para la sesión, y el truco del `DUMMY_HASH` (ver tema 4) |
| `services/solicitud.service.js` | **El reglamento de la mesa de ayuda** | Máquina de estados, códigos de seguimiento, historial y concurrencia |
| `services/usuario.service.js` | El alta de personal | Crea agentes; si dos intentan registrar el mismo email a la vez, responde "ya existe" en vez de romperse |
| `errors.js` | Los códigos de error | Cada tipo de fallo con su número (401, 404, 409) y su código para que la web reaccione |
| `prisma/schema.prisma` | El plano del archivero | Las tablas, sus columnas y relaciones |

### Frontend (la cara)

| Archivo | Su rol |
|---------|--------|
| `main.jsx` | Prende la web y monta sus capas: rutas → sesión → app |
| `api.js` | **El único teléfono** con el backend. Si una página hiciera sus propios `fetch`, las respuestas y errores se manejarían distinto en cada lado |
| `auth.jsx` | La sesión en pantalla. Al abrir la web llama a `/auth/me`: si la cookie sigue válida, "recuerda" quién eres sin volver a pedir contraseña |
| `App.jsx` | El plano de la web: qué pantalla va en cada URL + la guardia del panel (sin sesión → te manda al login) |
| `labels.js` | Diccionario: convierte `EN_PROCESO` en "En proceso" en un solo lugar |
| `pages/PublicForm.jsx` | La ventanilla pública |
| `pages/TrackPage.jsx` | La consulta por código (URL compartible) |
| `pages/LoginPage.jsx` | La puerta de los agentes |
| `pages/AdminDashboard.jsx` | El panel: gráficos + lista con filtros (los filtros los aplica el servidor, no el navegador) |
| `pages/AdminDetail.jsx` | El detalle de un pedido: historial, asignación y cambio de estado |

---

## 4. Los 5 temas que van a preguntar — explicados en simple

### Tema 1 — Que nadie engañe a la base de datos (inyección SQL)
**En criollo:** antes, si escribías algo como `x' OR '1'='1` en un campo, podías convencer a la base de que todo era verdadero. Acá eso es imposible: Prisma arma cada consulta con casilleros y lo que tú escribas **entra en un casillero**, nunca se convierte en parte de la instrucción.
**Dónde vive:** `db.js` (todo el acceso a datos usa Prisma; no hay una sola consulta escrita a mano en todo el proyecto).
**Para el video:** "No existe concatenación de strings en ninguna consulta; Prisma los parametriza."

### Tema 2 — Las contraseñas no se guardan, se "huellan" (hash)
**En criollo:** la contraseña nunca se almacena; se transforma en una huella irreversible. Para validar, se transforma tu intento y se comparan huellas. Además, si el email no existe, **igual se compara contra una huella falsa** — así nadie puede descubrir emails midiendo cuánto tarda el servidor.
**Dónde vive:** `services/auth.service.js` (bcrypt + `DUMMY_HASH`).
**Para el video:** "Siempre se ejecuta la misma operación, haya usuario o no: sin canal de tiempo no hay enumeración de emails."

### Tema 3 — La sesión: una credencial que el JavaScript no puede leer (cookie httpOnly + CSRF)
**En criollo:** al loguearte te dan una credencial guardada en una **cookie que solo el navegador maneja** — el código de la página (y por lo tanto un ataque XSS) no puede leerla. Esa cookie viene con tres candados:
- **HttpOnly**: el JavaScript no la ve.
- **SameSite**: el navegador no la presta cuando estás en un sitio ajeno (eso ya bloquea la mayoría de los ataques CSRF).
- **CORS + JSON obligatorio**: el servidor solo acepta pedidos desde la dirección de nuestra web, y solo acepta cuerpos JSON (un formulario malicioso de otro sitio no sabe mandar eso).
**En criollo honesto:** no usamos un "token CSRF" en cada formulario, porque estas tres capas lo reemplazan — **dilo explícitamente en el video**, no lo dejes para que lo encuentren.
**Dónde vive:** `controllers/auth.controller.js` (`cookieOptions`) y `app.js` (CORS).

### Tema 4 — Que nadie fuerce la puerta (rate limit)
**En criollo:** es la máquina de fichas: 10 intentos de login cada 15 minutos por IP (testeado con un test que espera el 429), 20 pedidos públicos cada 15 minutos, y 300 peticiones generales cada 15 minutos.
**Dónde vive:** `routes/auth.routes.js`, `routes/admin.routes.js`, `app.js`.

### Tema 5 — Que dos agentes no se pisen el trabajo (concurrencia)
**En criollo:** si dos agentes abren el mismo pedido a la vez y ambos le dan "En proceso → Resuelta", el segundo no debe pisar silenciosamente al primero. El cambio se hace con **"solo aplica si el estado sigue siendo el que yo leí"**: si alguien cambió primero, el servidor responde "fue modificado por otro usuario, recarga e intenta de nuevo". Y el historial se escribe en la misma operación: **nunca existe un cambio sin su anotación**.
**Dónde vive:** `services/solicitud.service.js` (`cambiarEstado` + `TRANSICIONES_VALIDAS`). Hay un test que simula exactamente esa carrera.
**Analogía de semáforo:** la máquina de estados es un semáforo — no te puedes poner en verde saltando el amarillo, y en rojo ya no hay movimiento.

---

## 5. Glosario: si suena esta palabra en la entrevista, es esto

| Palabra técnica | En una frase |
|-----------------|--------------|
| **Middleware** | Las puertas por las que pasa cada petición antes de llegar a su destino; cada puerta hace una revisión |
| **Endpoint** | Una dirección con la que la web habla con el cerebro (una URL + un método como GET o POST) |
| **ORM** | Un traductor entre el código y la base de datos (Prisma es el nuestro) |
| **JWT** | Un boleto firmado con fecha de vencimiento que dice "quien presenta esto es el usuario X" |
| **Transacción** | Hacer dos cosas juntas o no hacer ninguna (como una transferencia bancaria) |
| **Rate limit** | Tope de intentos por período de tiempo (la máquina de fichas) |
| **SPA** | Una página que cambia de vista sin recargar todo (nuestra React) |
| **CORS** | El portero que solo deja responder a las direcciones de la lista |
| **Comparar y fijar (compare-and-set)** | "Solo escribo si lo que hay sigue siendo lo que leí" — evita que dos personas pisen el mismo dato |

---

## 6. Orden de lectura recomendado (si tienes poco tiempo)

**Backend** — sigue una petición de punta a punta:
`server.js` → `config.js` → **`app.js`** → `db.js` → `routes/` → `validators/` → `middleware/auth.js` → `controllers/` → `errors.js` → `services/auth.service.js` → **`services/solicitud.service.js`** → `middleware/error.js` → `prisma/schema.prisma`

**Frontend** — sigue la sesión del usuario:
`main.jsx` → **`api.js`** → `auth.jsx` → `App.jsx` → `labels.js` → `pages/` (de la pública a la del panel)

**Con poco tiempo, lee solo3 archivos completos:** `app.js` (cómo entra todo), `services/solicitud.service.js` (dónde vive el negocio) y `api.js` + `auth.jsx` (cómo habla la web con el cerebro).

---

## 7. Esqueleto para el video (30 segundos por escena)

1. **Alta pública**: "La persona llena el formulario; el servidor valida en la puerta, crea la solicitud con su código y su historial en una sola transacción, y le devuelve el código."
2. **Consulta**: "Con el código, cualquiera ve el estado y el historial — sin datos sensibles como email o descripción."
3. **Login**: "El agente se autentica con bcrypt; el servidor responde con una cookie httpOnly que el JavaScript no puede leer."
4. **Panel**: "Ve gráficos y la bandeja; los filtros los resuelve el servidor, no el navegador."
5. **Gestión**: "Cambia el estado; la máquina de estados valida, el cambio es a prueba de carreras entre agentes y el historial queda anotado en la misma transacción."

**Práctica previa:** `npm test` en `backend/` (24 tests) es el mapa ejecutable de todo lo anterior — autenticación, rate limit, alta, tracking, la carrera entre agentes y los permisos.

---

## 8. Las mismas explicaciones, con imágenes

Si prefieres ver antes que leer: cada imagen lleva el código real resaltado, los números en el margen y la leyenda al lado. Los archivos están en [`imagenes/`](imagenes/).

### Código anotado (los3 archivos clave, en8 láminas)

**`app.js` — cómo recibe una petición:**

![app.js - las puertas de la petición](imagenes/codigo-01-appjs-puertas.png)

![app.js - producción y errores](imagenes/codigo-02-appjs-produccion.png)

**`solicitud.service.js` — donde vive el negocio:**

![Máquina de estados y código](imagenes/codigo-03-estados-codigo.png)

![crearSolicitud - todo o nada](imagenes/codigo-04-crear-solicitud.png)

![listarSolicitudes - filtros server-side](imagenes/codigo-05-listar.png)

![cambiarEstado - compare-and-set](imagenes/codigo-06-cambiar-estado.png)

**La web — cómo habla con el cerebro:**

![api.js - el único teléfono](imagenes/codigo-07-api-js.png)

![auth.jsx - la sesión en pantalla](imagenes/codigo-08-auth-jsx.png)

### La app real, capturada y anotada

![Formulario público](imagenes/app-01-formulario-publico.png)

![Consulta por código](imagenes/app-02-consultar-estado.png)

![Login de agentes](imagenes/app-03-login-agentes.png)

![Panel administrativo](imagenes/app-04-panel-admin.png)

![Detalle y cambio de estado](imagenes/app-05-detalle-solicitud.png)

### El resto del código (17 láminas más)

**Backend — arranque y configuración:**

![server + config + db](imagenes/codigo-09-arranque.png)

![errors.js](imagenes/codigo-10-errors.png)

**Backend — seguridad (los que más preguntan):**

![middleware/auth - requireAuth y requireRole](imagenes/codigo-11-middleware-auth.png)

![middleware error y validate](imagenes/codigo-12-cierre-validacion.png)

![rutas de sesión con rate limit](imagenes/codigo-13-rutas-auth.png)

![mapa de rutas admin](imagenes/codigo-14-rutas-admin.png)

![controllers de auth - cookie httpOnly](imagenes/codigo-16-controller-auth.png)

![services/auth - DUMMY_HASH y JWT](imagenes/codigo-18-service-auth.png)

**Backend — el resto:**

![validators en la puerta](imagenes/codigo-15-validators.png)

![controllers restantes](imagenes/codigo-17-controllers.png)

![services/usuario - carrera P2002](imagenes/codigo-19-service-usuarios.png)

![schema.prisma - modelo de datos](imagenes/codigo-20-schema.png)

**Frontend — estructura y pantallas:**

![main + App + labels](imagenes/codigo-21-frontend-arranque.png)

![pantallas públicas - form y tracking](imagenes/codigo-22-publicas.png)

![login](imagenes/codigo-23-login.png)

![dashboard](imagenes/codigo-24-dashboard.png)

![detalle](imagenes/codigo-25-detalle.png)

### Seguridad — los9 casos del reto con su código probatorio

Las láminas de la sección4 de los requerimientos (riesgo → mitigación → evidencia) están indexadas en [`security-owasp.md`](security-owasp.md#versión-con-imágenes--los9-casos-de-la-sección4), empezando por el resumen:

![Resumen de seguridad](imagenes/seguridad-00-resumen.png)