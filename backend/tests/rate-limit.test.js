import { describe, it, expect, vi } from "vitest";
import request from "supertest";

vi.mock("../src/db.js", () => ({
  prisma: {
    usuario: {
      findUnique: vi.fn().mockResolvedValue(null),
    },
  },
}));

import { createApp } from "../src/app.js";

describe("rate limit en /api/auth/login", () => {
  it("responde 429 a partir del intento 11 en la ventana", async () => {
    const app = createApp();
    const payload = { email: "fuerza@bruta.test", password: "clave-invalida" };

    for (let i = 0; i < 10; i += 1) {
      const res = await request(app).post("/api/auth/login").send(payload);
      expect(res.status).toBe(401);
    }

    const res = await request(app).post("/api/auth/login").send(payload);
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe("RATE_LIMIT");
  });
});
