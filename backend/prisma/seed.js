import "dotenv/config";
import bcrypt from "bcrypt";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const password = process.env.SEED_ADMIN_PASSWORD || "Admin123!";
  const passwordHash = await bcrypt.hash(password, 10);

  const admin = await prisma.usuario.upsert({
    where: { email: "admin@solicitudes.local" },
    update: {},
    create: {
      email: "admin@solicitudes.local",
      passwordHash,
      nombre: "Admin",
      rol: "ADMIN",
    },
  });

  const agente = await prisma.usuario.upsert({
    where: { email: "agente@solicitudes.local" },
    update: {},
    create: {
      email: "agente@solicitudes.local",
      passwordHash,
      nombre: "Agente de prueba",
      rol: "AGENTE",
    },
  });

  console.log("Usuarios seed listos:", admin.email, agente.email);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
