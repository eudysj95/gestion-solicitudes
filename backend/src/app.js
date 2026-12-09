/**
 * FACTORY DE LA APLICACIÓN EXPRESS (composición del middleware)
 *
 * El orden de los `app.use` NO es arbitrario — cada capa se monta antes que
 * la siguiente por una razón de seguridad o de flujo:
 *
 *   1. trust proxy      → detrás de Render, los rate limit y logs usan la IP real
 *   2. helmet           → cabeceras de seguridad (CSP, X-Frame-Options, etc.)
 *   3. cors             → solo el origin configurado en CORS_ORIGIN puede leer
 *                         respuestas con credenciales (cookies)
 *   4. express.json     → cuerpo limitado a 100kb; NO se parsea urlencoded,
 *                         lo que obliga a las mutaciones a ser JSON (refuerzo CSRF)
 *   5. rate limit       → techo global de 300 req/15min en /api
 *   6. rutas            → auth / solicitudes / admin (cada una con sus guards)
 *   7. estáticos + SPA  → solo en producción, si existe el build del frontend
 *   8. notFound/error   → cierre centralizado: nunca se filtran stack traces
 *
 * createApp() en vez de app directo → los tests pueden crear la app sin
 * escuchar puertos (Supertest la maneja en memoria).
 */
import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { config } from "./config.js";
import { errorHandler, notFound } from "./middleware/error.js";
import { authRouter } from "./routes/auth.routes.js";
import { solicitudesRouter, adminRouter } from "./routes/admin.routes.js";

export function createApp() {
  const app = express();

  app.set("trust proxy", 1);
  app.use(helmet());
  app.use(
    cors({
      origin: config.corsOrigin,
      credentials: true,
    })
  );
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: { code: "RATE_LIMIT", message: "Demasiadas peticiones. Intenta más tarde." } },
  });
  app.use("/api", apiLimiter);

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/api/auth", authRouter);
  app.use("/api/solicitudes", solicitudesRouter);
  app.use("/api/admin", adminRouter);

  const frontendDist = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "../../frontend/dist"
  );

  if (config.isProduction && fs.existsSync(frontendDist)) {
    app.use(express.static(frontendDist));
    app.get("*", (req, res, next) => {
      if (req.path.startsWith("/api")) return next();
      res.sendFile(path.join(frontendDist, "index.html"));
    });
  }

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
