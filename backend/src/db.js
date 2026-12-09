/**
 * CLIENTE PRISMA (singleton compartido).
 * Prisma genera consultas PARAMETRIZADAS: los inputs del usuario nunca se
 * concatenan en SQL, lo que elimina la inyección SQL por construcción.
 */
import { PrismaClient } from "@prisma/client";

export const prisma = new PrismaClient();
