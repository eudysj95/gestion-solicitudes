/**
 * CONTROLLER DE AUTENTICACIÓN (traductor HTTP ↔ auth.service)
 * Su única responsabilidad con la sesión: emitir/limpiar la cookie.
 * El token viaja SOLO en la cookie, jamás en el body de la respuesta.
 */
import { login as loginService } from "../services/auth.service.js";
import { config } from "../config.js";

export const COOKIE_NAME = "token";

// Cookies de sesión: httpOnly (JS no la lee → mitiga robo por XSS),
// Secure solo en producción (en http://localhost rompería el dev),
// SameSite=Lax (el navegador no la envía en peticiones cross-site →
// base de la defensa CSRF junto con CORS y el body JSON obligatorio).
function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: config.isProduction,
    path: "/",
  };
}

export async function login(req, res, next) {
  try {
    const { token, user } = await loginService(req.body.email, req.body.password);
    res.cookie(COOKIE_NAME, token, { ...cookieOptions(), maxAge: 8 * 60 * 60 * 1000 });
    res.json({ user });
  } catch (err) {
    next(err);
  }
}

export function logout(req, res) {
  res.clearCookie(COOKIE_NAME, cookieOptions());
  res.status(204).end();
}

export function me(req, res) {
  res.json({ user: req.user });
}
