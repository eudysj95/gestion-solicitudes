# Feature: Sistema de Gestión de Solicitudes (reto de entrevista)

Objetivo: app web para registrar y gestionar solicitudes (dominio Soporte de TI) que el usuario pueda explicar en video de 3-5 min + entrevista técnica. Branch: `feat/gestion-solicitudes` (repo local nuevo; push/PR solo con confirmación del usuario). Delivery: `feature-branch-chain` (decisión del usuario 2026-12-08: PRs encadenados al crear el remoto); test runner: Vitest + Supertest (backend). Forecast: ~2300 líneas autoreadas.

## Specs

- S1 (reto, verbatim parcial — texto truncado en almacenamiento): "2. El reto: Sistema de Gestión de Solicitudes" / "Debe desarrollar una aplicación web para registrar y gestionar solicitudes. El modelo es deliberadamen..." [cortado]. Fuente completa del digest: Engram obs-617.
- S2 (dominio, decisión confirmada obs-618): Soporte de TI (mesa de ayuda). Categorías: Acceso/usuarios, Hardware, Software, Red/Internet, Impresoras.
- S3 (stack, decisión confirmada obs-618; verbatim: "elijamos el dominio que menos complicaciones tenga tanto para programar como para explicarlo yo, aparte de eso quiero que elijamos las tecnologías que vamos a usar ahí arriba me hablaste de typescript..."): React + Vite + JavaScript (NO TypeScript — documentar decisión en README), Node + Express, MySQL + Prisma (revisado 2026-12-09 → PostgreSQL, ver L10), JWT en cookie httpOnly + bcrypt, express-validator, express-rate-limit, helmet, recharts. API desacoplada (Express + SPA React).
- S4 (arquitectura, decisión confirmada obs-619; verbatim: "si me parece bien, tengo una pregunta, consideras que trabajaremos con mvc?"): arquitectura por capas (routes → controllers → services → Prisma), NO MVC clásico — las vistas viven en React. Soundbite: "API desacoplada con React, arquitectura por capas equivalente a MVC: rutas, controllers, services y modelo Prisma".
- S5 (auth, decisión confirmada obs-620): registro público sin autenticación para crear solicitudes; panel admin con autenticación (JWT).
- S6 (código de seguimiento, decisión confirmada obs-620): formato `SOL-2026-000123`.
- S7 (estados, decisión confirmada obs-620): Recibida, En proceso, Resuelta, Rechazada. Historial de cambios: autor, fecha, de→a.
- S8 (entidades, del reto): mínimo 3 entidades — solicitudes, historial_estados, usuarios.
- S9 (seguridad, verbatim): "En el video y en la entrevista técnica posterior se solicitará explicar cómo se mitiga cada una de estas amenazas en el código entregado." → mitigaciones OWASP Top 10 mapeadas y explicables (prioridad de evaluación #1).
- S10 (extras, verbatim: "5. Elementos valorados adicionalmente • Pruebas automatizadas..."): pruebas automatizadas; valorados además roles, export, Docker, TS, responsive.
- S11 (entregables, digest obs-617): Git repo + README (instalación, .env.example, decisiones técnicas, mejoras futuras, credenciales admin de prueba), URL desplegada (Vercel/Netlify + Render/Railway/Fly + Neon/Railway), video 3-5 min.
- S12 (plazo/IA, verbatim parcial: "me mandaron a hacer una aplicación web para medir mis conocimientos y me dieron 4 días, permiten e..." [cortado]): 4 días; IA permitida pero el candidato debe explicar TODO el código en el video + entrevista.
- SA1 (supuesto): campos de solicitud — título, descripción, categoría, prioridad, nombre_solicitante, email_solicitante.
- SA2 (supuesto): consulta pública de estado por código de seguimiento.
- SA3 (supuesto): usuarios del sistema = agentes/admins de la mesa de ayuda (rol: admin | agente).
- SA4 (supuesto): máquina de estados — Recibida → En proceso → (Resuelta | Rechazada); Recibida → Rechazada. Resuelta y Rechazada son finales.

## Tasks

- T1 | S2,S6,S7,S8,SA1,SA4 | inline | Diseño modelo de datos (ER + schema.prisma) | hecho — 4ef78fa (Risk: none)
- T2 | S3,S5,SA2 | inline | Diseño superficie API (rutas, DTOs) | hecho — c8ecf7f (Risk: none)
- T3 | S9 | inline | Plan de seguridad mapeado a OWASP | hecho — d4fccb7 (Risk: none)
- T4 | S3,S4 | inline | Scaffold backend Express + frontend React/Vite | hecho — 9b90d70 (Risk: none)
- T5 | S3,S5,S9 | inline | Auth JWT httpOnly + bcrypt + rate limit + validación | hecho — a4c7a3f (Risk: item 2 auth) — 8 tests
- T6 | S1,S2,S6,S7 | inline | Solicitudes: alta, estados, historial, código de seguimiento | hecho — ae8a1b3 (Risk: items 2 y 4 — roles + compare-and-set) — 14 tests; suite 22/22
- T7 | S1,S6,SA2 | inline | Formulario público + consulta por tracking | hecho — a738a19 (Risk: none) — junto con T8 (shell compartido)
- T8 | S3,S10 | inline | Panel admin + dashboard recharts | hecho — a738a19 (Risk: none)
- T9 | S10 | inline | Tests auth + endpoints críticos | hecho — a4c7a3f + ae8a1b3 (22/22: auth 7, rate limit 1, solicitudes 14)
- T10 | S11 | inline | README + .env.example + config deploy + seed admin | hecho — de50c4d (Risk: item 5 delivery: SPA serving en producción) + 02b560a fix schema (datasource) + migración init

## Log

- L1 (petición original del usuario, fragmentos verbatim — el texto completo quedó truncado en el almacenamiento de prompts; digest completo en Engram obs-617):
  - "hablemos primero antes de programar nada, fui a una entrevista técnica para un puesto de programador, me mandaron a hacer una aplicación web para medir mis conocimientos y me dieron 4 días, permiten e..."
  - "Ya me pasaron los requerimientos de la aplicación:\n\n2. El reto: Sistema de Gestión de Solicitudes\nDebe desarrollar una aplicación web para registrar y gestionar solicitudes. El modelo es deliberadamen..."
  - "En el video y en la entrevista técnica posterior se solicitará explicar cómo se mitiga cada una de estas \namenazas en el código entregado.\n5. Elementos valorados adicionalmente\n• Pruebas automatizadas..."
- L2 (2026-12-08): sesión de planificación sin código (obs-617..621): dominio, stack, arquitectura y handoff confirmados. El usuario pide commits automáticos sin push (push solo con su confirmación; aún no hay repo remoto).
- L3 (2026-12-08): "listo, ya en pro, arranca" — autorización explícita de implementación con modelo Pro.
- L4 (2026-12-08): fase de diseño completa (T1-T3) con Pro según la estrategia acordada. Commits: 160994b (feature doc), 4ef78fa (modelo de datos), c8ecf7f (API), d4fccb7 (seguridad OWASP). Código de seguimiento: derivado del id (`SOL-{año}-{id:06d}`) — tradeoff documentado en docs/data-model.md.
- L5 (2026-12-08): backend implementado (T4-T6). RED observado antes de cada bloque (auth: 7/7 rojos → 7/7 verdes; solicitudes: módulo faltante → 14/14 verdes). Bug de fixture en tests (faltaba `historial: []`) corregido. Decisiones: código de seguimiento asignado en la transacción de alta (columna nullable + UNIQUE); transiciones con compare-and-set (`updateMany` condicional) para carreras entre agentes; rate limit login 10/15min (IPs compartidas de oficina). Diferencial N/A (greenfield). Verificación independiente: al cierre de la feature (un solo verifier para entregas inline).
- L6 (2026-12-08): frontend completo (T7-T8, commit a738a19 — shell/labels/api compartidos, un solo commit para no dejar la app rota a mitad). T10 (de50c4d): README + docker-compose + SPA serving en producción (smoke test: health ok, fallback SPA ok, 404 JSON en /api). BUG ENCONTRADO Y CORREGIDO (02b560a): el schema.prisma de T1 tenía el bloque `datasource` incompleto (faltaba el header); `prisma validate` lo detectó al generar la migración. Suite 22/22. Forecast acumulado: ~2300 líneas autoreadas (>400) — cadena de PRs pendiente de decidir cuando exista repo remoto. Verificador independiente: lanzado al cierre (items 2 y 4 nombrados en Risk).
- L7 (2026-12-08): verificador independiente (scratch /tmp, workspace intacto) → PASS, 0 blockers, 8 advisories. Lote de corrección 886793c cierra: A1 paths del doc OWASP (el evaluador buscaba archivos con nombres viejos), A2 timing side-channel en login (bcrypt contra hash dummy), A3 page negativa → 500 (clamp), A5 carrera email duplicado P2002 → 500 (mapeado a 409). Tests fijados (24/24). Advisories abiertos aceptados: A4 sin test del rate limit del formulario (verificado en vivo), A6 bundle 738kB (code-splitting futura), A7 extras S10 (export/responsive/Docker amplio) documentados como mejoras, A8 deploy URL + video (acciones humanas del usuario). Esquema del reto cubierto; cierre de feature.
- L8 (2026-12-08, usuario en Flash): "con respecto a lo de los productos quiero que sean encadenados" → estrategia de delivery confirmada: **feature-branch-chain** (PRs encadenados cuando exista repo remoto). Cortes previstos: PR1 diseño+modelo (160994b..d4fccb7), PR2 backend (9b90d70..ae8a1b3+02b560a), PR3 frontend (a738a19), PR4 docs+fixes (de50c4d..5db3a0c).
- L9 (2026-12-08): remoto creado y cadena armada. Repo `eudysj95/gestion-solicitudes` (PRIVATE — flip con `gh repo edit --visibility public` cuando se pase al evaluador). Estructura: stacked-to-main (sin tracker; cada slice cae en orden en main) con 4 ramas `feat/gestion-solicitudes-0N-*` y 4 PRs encadenados: #5 diseño→main, #6 backend→#5, #7 frontend→#6, #8 docs+fixes→#7. Issues #1–#4 con label `status:approved` vinculados (`Closes #N`), labels `type:*` por PR. Ajuste de cortes vs L8: el fix del schema (02b560a) quedó en el PR #8 por orden real de la historia (vino después del frontend); documentado en los Chain Contexts (PR #6 lo lista como follow-up). Budgets: #5 288/400 ✓, #6 6649/400 size:exception (lockfiles), #7 1419/400 size:exception (commit único), #8 291/400 ✓. Merge order para el usuario: merge #5 con "delete branch" → GitHub retargetea #6 a main → repetir. Commits nuevos en la rama feat: 3a2e84b (gitignore .atl/). Push a main + 4 children hechos.
- L10 (2026-12-09): **MySQL → PostgreSQL** para deploy en Render (usuario: "¿el documento permite postgres?" → sí, el reto dice verbatim "MySQL/PostgreSQL + ORM"; Neon en entregables es Postgres). Render solo gestiona Postgres. Cambios: schema provider, migración base regenerada (`prisma migrate diff --from-empty`), docker-compose → postgres:18, README/.env.example/tests setup. Verificación local end-to-end en Postgres 18: alta → tracking → transición con historial → stats, suite 24/24. S3 queda revisado; decisión documentada como soundbite de entrevista.
