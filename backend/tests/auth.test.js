import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import bcrypt from "bcrypt";

vi.mock("../src/db.js", () => ({
  prisma: {
    usuario: {
      findUnique: vi.fn(),
    },
  },
}));

import { prisma } from "../src/db.js";
import { createApp } from "../src/app.js";

const app = createApp();

const passwordHash = bcrypt.hashSync("Secreta123", 4);

const usuarioAdmin = {
  id: 1,
  email: "admin@test.com",
  passwordHash,
  nombre: "Admin",
  rol: "ADMIN",
  activo: true,
  createdAt: new Date("2026-01-01"),
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("POST /api/auth/login", () => {
  it("responde 200, setea cookie httpOnly y no expone el hash", async () => {
    prisma.usuario.findUnique.mockResolvedValue(usuarioAdmin);

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "admin@test.com", password: "Secreta123" });

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ id: 1, email: "admin@test.com", rol: "ADMIN" });
    expect(JSON.stringify(res.body)).not.toContain("passwordHash");
    expect(JSON.stringify(res.body)).not.toContain(passwordHash);

    const cookie = res.headers["set-cookie"][0];
    expect(cookie).toContain("token=");
    expect(cookie).toContain("HttpOnly");
  });

  it("responde 401 con el mismo mensaje exista o no el email (sin enumeración)", async () => {
    prisma.usuario.findUnique.mockResolvedValue(null);

    const resInexistente = await request(app)
      .post("/api/auth/login")
      .send({ email: "nadie@test.com", password: "Secreta123" });

    prisma.usuario.findUnique.mockResolvedValue(usuarioAdmin);

    const resPassword = await request(app)
      .post("/api/auth/login")
      .send({ email: "admin@test.com", password: "otra-clave" });

    expect(resInexistente.status).toBe(401);
    expect(resPassword.status).toBe(401);
    expect(resInexistente.body.error.message).toBe(resPassword.body.error.message);
    expect(resInexistente.body.error.message).toBe("Credenciales inválidas");
  });

  it("responde 400 si falta el password", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: "admin@test.com" });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rechaza usuarios desactivados con 401", async () => {
    prisma.usuario.findUnique.mockResolvedValue({ ...usuarioAdmin, activo: false });

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "admin@test.com", password: "Secreta123" });

    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe("Credenciales inválidas");
  });
});

describe("GET /api/auth/me", () => {
  it("responde 401 sin cookie", async () => {
    const res = await request(app).get("/api/auth/me");

    expect(res.status).toBe(401);
  });

  it("responde 200 con el usuario de la sesión", async () => {
    prisma.usuario.findUnique.mockResolvedValue(usuarioAdmin);

    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: "admin@test.com", password: "Secreta123" });

    const cookie = login.headers["set-cookie"][0];
    const res = await request(app).get("/api/auth/me").set("Cookie", cookie);

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe("admin@test.com");
    expect(res.body.user).not.toHaveProperty("passwordHash");
  });
});

describe("POST /api/auth/logout", () => {
  it("responde 204 y limpia la cookie", async () => {
    const res = await request(app).post("/api/auth/logout");

    expect(res.status).toBe(204);
    const cookie = res.headers["set-cookie"][0];
    expect(cookie).toContain("token=;");
  });
});
