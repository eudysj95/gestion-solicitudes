/**
 * CONTROLLER DE SOLICITUDES (delgado a propósito)
 * Solo: sanear params/query, delegar en el service y devolver JSON.
 * Toda la regla de negocio vive en services/solicitud.service.js.
 * El patrón try/catch → next(err) evita que un error de dominio
 * (lanzado como AppError) se convierta en un unhandled rejection.
 */
import * as solicitudService from "../services/solicitud.service.js";
import { NotFoundError } from "../errors.js";

// :id llega como string desde la URL. Un valor no numérico (NaN) se
// responde 404 en vez de dejar que Prisma reviente con un 500.
function idDeParams(req) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw new NotFoundError("Solicitud no encontrada");
  return id;
}

export async function crear(req, res, next) {
  try {
    res.status(201).json(await solicitudService.crearSolicitud(req.body));
  } catch (err) {
    next(err);
  }
}

export async function track(req, res, next) {
  try {
    res.json(await solicitudService.obtenerPublica(req.params.codigo));
  } catch (err) {
    next(err);
  }
}

export async function listar(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(Math.max(1, Number(req.query.pageSize) || 20), 100);
    res.json(
      await solicitudService.listarSolicitudes({
        estado: req.query.estado,
        categoria: req.query.categoria,
        q: req.query.q,
        page,
        pageSize,
      })
    );
  } catch (err) {
    next(err);
  }
}

export async function detalle(req, res, next) {
  try {
    res.json(await solicitudService.obtenerDetalle(idDeParams(req)));
  } catch (err) {
    next(err);
  }
}

export async function cambiarEstado(req, res, next) {
  try {
    const { estadoNuevo, comentario } = req.body;
    res.json(
      await solicitudService.cambiarEstado(idDeParams(req), estadoNuevo, req.user.id, comentario ?? null)
    );
  } catch (err) {
    next(err);
  }
}

export async function asignar(req, res, next) {
  try {
    res.json(await solicitudService.asignar(idDeParams(req), req.body.usuarioAsignadoId));
  } catch (err) {
    next(err);
  }
}

export async function stats(req, res, next) {
  try {
    res.json(await solicitudService.estadisticas());
  } catch (err) {
    next(err);
  }
}
