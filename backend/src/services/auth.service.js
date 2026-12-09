/**
 * SERVICIO DE AUTENTICACIÓN (JWT + bcrypt)
 *
 * Decisión de seguridad clave: el token NUNCA viaja en el body de la
 * respuesta — se emite como cookie httpOnly, de modo que el JavaScript del
 * navegador no puede leerlo (mitiga robo de token por XSS). La cookie es
 * SameSite=Lax + Secure en producción, lo que además aporta la defensa
 * CSRF junto con el CORS restringido y el body JSON obligatorio.
 */
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { prisma } from "../db.js";
import { config } from "../config.js";
import { AuthError } from "../errors.js";

const JWT_EXPIRES_IN = "8h";

// Hash real de bcrypt usado SOLO cuando el usuario no existe o está
// inactivo: bcrypt.compare tarda lo mismo con él que con un hash válido.
// Sin esto, un login con email inexistente respondería más rápido que uno
// con email existente y un atacante podría enumerar emails por timing
// (canal lateral). Siempre se ejecuta compare, haya usuario o no.
const DUMMY_HASH = "$2b$10$JTqfpWdbu8z0xsV3bGgE3eenni9W1lPJo9Pe41cvUZ8JCdR0wCzgu";

// Campos seguros para el cliente: jamás se expone passwordHash.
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
