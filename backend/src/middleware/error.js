/**
 * CIERRE CENTRAL DE ERRORES (últimos middleware antes de responder)
 *
 * - notFound: 404 genérico para cualquier ruta no montada (sin revelar
 *   qué sí existe).
 * - errorHandler: en producción responde "Error interno del servidor" para
 *   los 500 y NUNCA adjunta `details` ni stack traces; en desarrollo sí
 *   muestra detalles para depurar. Los errores de dominio (status < 500)
 *   sí conservan su mensaje: son mensajes pensados para el usuario final.
 * - entity.parse.failed → cuerpo que no era JSON válido (400 controlado).
 */
import { config } from "../config.js";

export function notFound(req, res) {
  res.status(404).json({
    error: { code: "NOT_FOUND", message: "Recurso no encontrado" },
  });
}

export function errorHandler(err, req, res, next) {
  console.error("[error]", err.message);

  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      error: { code: "BAD_JSON", message: "El cuerpo de la petición no es JSON válido" },
    });
  }

  const status = err.status || 500;
  res.status(status).json({
    error: {
      code: err.code || "INTERNAL_ERROR",
      message: status === 500 ? "Error interno del servidor" : err.message,
      ...(config.isProduction ? {} : { details: err.details }),
    },
  });
}
