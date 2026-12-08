import bcrypt from "bcrypt";
import { prisma } from "../db.js";
import { ConflictError } from "../errors.js";
import { publicUser } from "./auth.service.js";

export async function crearUsuario({ email, password, nombre, rol }) {
  const existente = await prisma.usuario.findUnique({ where: { email } });
  if (existente) {
    throw new ConflictError("El email ya está registrado", "EMAIL_TAKEN");
  }

  const passwordHash = await bcrypt.hash(password, 10);
  try {
    const user = await prisma.usuario.create({
      data: { email, passwordHash, nombre, rol: rol || "AGENTE" },
    });
    return publicUser(user);
  } catch (err) {
    if (err.code === "P2002") {
      throw new ConflictError("El email ya está registrado", "EMAIL_TAKEN");
    }
    throw err;
  }
}

export async function listarUsuarios() {
  return prisma.usuario.findMany({
    where: { activo: true },
    select: { id: true, email: true, nombre: true, rol: true, activo: true, createdAt: true },
    orderBy: { nombre: "asc" },
  });
}
