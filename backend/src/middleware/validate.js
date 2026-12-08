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
