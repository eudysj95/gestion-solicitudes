import { body } from "express-validator";

export const loginRules = [
  body("email")
    .trim()
    .isEmail()
    .withMessage("Email inválido")
    .customSanitizer((value) => value.toLowerCase()),
  body("password").isString().notEmpty().withMessage("Password requerido"),
];
