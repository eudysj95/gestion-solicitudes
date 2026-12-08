import { login as loginService } from "../services/auth.service.js";
import { config } from "../config.js";

export const COOKIE_NAME = "token";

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
