import jwt from "jsonwebtoken";
import { config } from "../config.js";
import { prisma } from "../db.js";

function unauthorized(res) {
  return res.status(401).json({
    error: { code: "UNAUTHENTICATED", message: "No autenticado" },
  });
}

export async function requireAuth(req, res, next) {
  const token = req.cookies?.token;
  if (!token) return unauthorized(res);

  try {
    const payload = jwt.verify(token, config.jwtSecret);
    const user = await prisma.usuario.findUnique({ where: { id: payload.sub } });

    if (!user || !user.activo) return unauthorized(res);

    req.user = { id: user.id, email: user.email, nombre: user.nombre, rol: user.rol };
    next();
  } catch {
    return unauthorized(res);
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.rol)) {
      return res.status(403).json({
        error: { code: "FORBIDDEN", message: "Permisos insuficientes" },
      });
    }
    next();
  };
}
