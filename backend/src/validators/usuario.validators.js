/**
 * Reglas de creación de usuarios (solo las invoca el rol ADMIN).
 * password acotado a 8–72 caracteres: 8 es el mínimo exigido y 72 es el
 * límite técnico de bcrypt (trunca el hash más allá de ese largo).
 */
import { body } from "express-validator";

export const crearUsuarioRules = [
  body("email")
    .trim()
    .isEmail()
    .withMessage("Email inválido")
    .customSanitizer((value) => value.toLowerCase()),
  body("password")
    .isString()
    .isLength({ min: 8, max: 72 })
    .withMessage("La contraseña debe tener entre 8 y 72 caracteres"),
  body("nombre").trim().isLength({ min: 2, max: 120 }).withMessage("Nombre inválido"),
  body("rol").optional().isIn(["ADMIN", "AGENTE"]).withMessage("Rol inválido"),
];
