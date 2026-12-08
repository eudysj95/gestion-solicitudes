import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { prisma } from "../db.js";
import { config } from "../config.js";
import { AuthError } from "../errors.js";

const JWT_EXPIRES_IN = "8h";

const DUMMY_HASH = "$2b$10$JTqfpWdbu8z0xsV3bGgE3eenni9W1lPJo9Pe41cvUZ8JCdR0wCzgu";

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
  const hashComparar = user && user.activo ? user.passwordHash : DUMMY_HASH;
  const coincide = await bcrypt.compare(password, hashComparar);

  if (!user || !user.activo || !coincide) {
    throw new AuthError("Credenciales inválidas");
  }

  const token = jwt.sign({ sub: user.id, rol: user.rol }, config.jwtSecret, {
    expiresIn: JWT_EXPIRES_IN,
  });

  return { token, user: publicUser(user) };
}
