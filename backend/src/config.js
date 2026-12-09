/**
 * CONFIGURACIÓN CENTRALIZADA (una sola fuente de verdad del env)
 *
 * required() hace fall-fast: si falta una variable crítica, la app NO arranca
 * en lugar de arrancar "a medias" con valores undefined. En producción las
 * variables viven en Render (dashboard → Environment), nunca en el repo.
 */
import dotenv from "dotenv";

dotenv.config();

function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Falta la variable de entorno ${name} (ver .env.example)`);
  }
  return value;
}

export const config = {
  databaseUrl: required("DATABASE_URL"),
  jwtSecret: required("JWT_SECRET"),
  port: Number(process.env.PORT || 4000),
  corsOrigin: process.env.CORS_ORIGIN || "http://localhost:5173",
  nodeEnv: process.env.NODE_ENV || "development",
  isProduction: process.env.NODE_ENV === "production",
};
