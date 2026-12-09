/**
 * PUENTE entre express-validator y el resto del pipeline.
 * Las reglas de cada endpoint viven en validators/; esta función solo
 * recolecta los errores y, si los hay, responde 400 sin llegar nunca
 * al controller (el borde valida, el service confía en datos ya saneados).
 */
import { validationResult } from "express-validator";

export function validate(req, res, next) {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();

  return res.status(400).json({
    error: {
      code: "VALIDATION_ERROR",
      message: "Datos inválidos",
      details: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    },
  });
}
