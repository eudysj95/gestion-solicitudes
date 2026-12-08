import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { prisma } from "../db.js";
import { config } from "../config.js";

const JWT_EXPIRES_IN = "8h";

export class AuthError extends Error {
  constructor(message, status = 401, code = "AUTH_FAILED") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    nombre: user.nombre,
    rol: user.rol,
    activo: user.activo,
    createdAt: user.createdAt,
  };
}

export async function login(email, password) {
  const user = await prisma.usuario.findUnique({ where: { email: email.toLowerCase() } });
  const valido = user && user.activo && (await bcrypt.compare(password, user.passwordHash));

  if (!valido) {
    throw new AuthError("Credenciales inválidas");
  }

  const token = jwt.sign({ sub: user.id, rol: user.rol }, config.jwtSecret, {
    expiresIn: JWT_EXPIRES_IN,
  });

  return { token, user: publicUser(user) };
}
