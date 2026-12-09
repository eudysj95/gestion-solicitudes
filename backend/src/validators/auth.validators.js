/**
 * Reglas de validación del login (borde de la API).
 * El email se normaliza a minúsculas: evita que "Admin@x" y "admin@x"
 * sean cuentas distintas según cómo se guardó el dato.
 */
import { body } from "express-validator";

export const loginRules = [
  body("email")
    .trim()
    .isEmail()
    .withMessage("Email inválido")
    .customSanitizer((value) => value.toLowerCase()),
  body("password").isString().notEmpty().withMessage("Password requerido"),
];
