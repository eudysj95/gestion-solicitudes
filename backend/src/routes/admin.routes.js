/**
 * RUTAS PÚBLICAS Y ADMINISTRATIVAS (dos routers en un archivo por cercanía
 * del dominio; montados en /api/solicitudes y /api/admin respectivamente)
 *
 *   PÚBLICOS (sin sesión):
 *     POST /api/solicitudes              → alta del formulario público
 *                                           (rate limit 20/15min: evita
 *                                           spam de solicitudes)
 *     GET  /api/solicitudes/track/:código → consulta pública por código
 *
 *   ADMIN (requireAuth en todo el router → 401 sin sesión):
 *     GET   /admin/solicitudes[/:id]      → listado paginado / detalle
 *     PATCH /admin/solicitudes/:id/estado → transición de estado (auditoría)
 *     PATCH /admin/solicitudes/:id/asignacion
 *     GET   /admin/stats                  → agregados del dashboard
 *     GET   /admin/usuarios               → agentes para el combo de asignación
 *     POST  /admin/usuarios               → SOLO rol ADMIN (requireRole)
 *
 * Los validators corren ANTES del validate middleware y ANTES del controller:
 * el borde valida; el service recibe datos ya saneados.
 */
import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  crearSolicitudRules,
  cambiarEstadoRules,
  asignacionRules,
} from "../validators/solicitud.validators.js";
import { crearUsuarioRules } from "../validators/usuario.validators.js";
import { validate } from "../middleware/validate.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import * as solicitudController from "../controllers/solicitud.controller.js";
import * as usuarioController from "../controllers/usuario.controller.js";

const publicFormLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: { code: "RATE_LIMIT", message: "Demasiadas solicitudes. Intenta más tarde." },
  },
});

export const solicitudesRouter = Router();

solicitudesRouter.post("/", publicFormLimiter, crearSolicitudRules, validate, solicitudController.crear);
solicitudesRouter.get("/track/:codigo", solicitudController.track);

export const adminRouter = Router();

adminRouter.use(requireAuth);

adminRouter.get("/solicitudes", solicitudController.listar);
adminRouter.get("/solicitudes/:id", solicitudController.detalle);
adminRouter.patch(
  "/solicitudes/:id/estado",
  cambiarEstadoRules,
  validate,
  solicitudController.cambiarEstado
);
adminRouter.patch(
  "/solicitudes/:id/asignacion",
  asignacionRules,
  validate,
  solicitudController.asignar
);
adminRouter.get("/stats", solicitudController.stats);

adminRouter.get("/usuarios", usuarioController.listar);
adminRouter.post(
  "/usuarios",
  requireRole("ADMIN"),
  crearUsuarioRules,
  validate,
  usuarioController.crear
);
