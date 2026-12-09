/**
 * RUTAS DE AUTENTICACIÓN  →  montadas en /api/auth
 *   POST /login   (rate limit propio: 10 intentos / 15 min por IP)
 *   POST /logout
 *   GET  /me      (requiere sesión; la usa la UI al cargar para restaurarla)
 *
 * El rate limit del login es más estricto que el global a propósito:
 * es el endpoint que protege contra fuerza bruta.
 */
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { loginRules } from "../validators/auth.validators.js";
import { validate } from "../middleware/validate.js";
import { requireAuth } from "../middleware/auth.js";
import * as authController from "../controllers/auth.controller.js";

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: { code: "RATE_LIMIT", message: "Demasiados intentos de login. Intenta más tarde." },
  },
});

export const authRouter = Router();

authRouter.post("/login", loginLimiter, loginRules, validate, authController.login);
authRouter.post("/logout", authController.logout);
authRouter.get("/me", requireAuth, authController.me);
