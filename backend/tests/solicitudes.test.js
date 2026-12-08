import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";

vi.mock("../src/db.js", () => {
  const prisma = {
    solicitud: {
      create: vi.fn(),
      update: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      updateMany: vi.fn(),
      groupBy: vi.fn(),
    },
    historialEstado: {
      create: vi.fn(),
    },
    usuario: {
      create: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
    },
  };
  prisma.$transaction = vi.fn(async (fn) => fn(prisma));
  return { prisma };
});

import { prisma } from "../src/db.js";
import { createApp } from "../src/app.js";
import { generarCodigo } from "../src/services/solicitud.service.js";

const app = createApp();

const adminUser = {
  id: 1,
  email: "admin@test.com",
  nombre: "Admin",
  rol: "ADMIN",
  activo: true,
  createdAt: new Date("2026-01-01"),
};

const cookieAdmin = `token=${jwt.sign({ sub: 1, rol: "ADMIN" }, process.env.JWT_SECRET, { expiresIn: "1h" })}`;

const datosPublicos = {
  titulo: "No enciende la notebook",
  descripcion: "El equipo no da señal al presionar el botón de encendido.",
  categoria: "HARDWARE",
  prioridad: "ALTA",
  nombreSolicitante: "María Gómez",
  emailSolicitante: "maria@empresa.com",
};

function solicitudBase(extra = {}) {
  return {
    id: 123,
    codigo: generarCodigo(123),
    titulo: datosPublicos.titulo,
    descripcion: datosPublicos.descripcion,
    categoria: "HARDWARE",
    estado: "RECIBIDA",
    prioridad: "ALTA",
    nombreSolicitante: datosPublicos.nombreSolicitante,
    emailSolicitante: datosPublicos.emailSolicitante,
    usuarioAsignadoId: null,
    usuarioAsignado: null,
    historial: [],
    createdAt: new Date("2026-06-01T10:00:00Z"),
    updatedAt: new Date("2026-06-01T10:00:00Z"),
    ...extra,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  prisma.$transaction.mockImplementation(async (fn) => fn(prisma));
  prisma.usuario.findUnique.mockResolvedValue(adminUser);
});

describe("generarCodigo", () => {
  it("usa el formato SOL-{año}-{id de 6 dígitos}", () => {
    expect(generarCodigo(123, new Date("2026-04-01"))).toBe("SOL-2026-000123");
  });
});

describe("POST /api/solicitudes (público)", () => {
  it("responde 201 con código de seguimiento y crea el historial inicial", async () => {
    const creada = solicitudBase({ codigo: null });
    const completa = solicitudBase();

    prisma.solicitud.create.mockResolvedValue(creada);
    prisma.solicitud.update.mockResolvedValue(completa);
    prisma.historialEstado.create.mockResolvedValue({});

    const res = await request(app).post("/api/solicitudes").send(datosPublicos);

    expect(res.status).toBe(201);
    expect(res.body.codigo).toMatch(/^SOL-\d{4}-\d{6}$/);
    expect(res.body.estado).toBe("RECIBIDA");

    expect(prisma.solicitud.create).toHaveBeenCalled();
    const historial = prisma.historialEstado.create.mock.calls[0][0].data;
    expect(historial).toMatchObject({
      solicitudId: 123,
      estadoAnterior: null,
      estadoNuevo: "RECIBIDA",
    });
  });

  it("responde 400 con VALIDATION_ERROR si la categoría no existe", async () => {
    const res = await request(app)
      .post("/api/solicitudes")
      .send({ ...datosPublicos, categoria: "OTRA" });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(prisma.solicitud.create).not.toHaveBeenCalled();
  });
});

describe("GET /api/solicitudes/track/:codigo (público)", () => {
  it("responde 200 sin exponer datos internos del agente", async () => {
    const solicitud = solicitudBase({
      historial: [
        {
          id: 1,
          estadoAnterior: null,
          estadoNuevo: "RECIBIDA",
          createdAt: new Date("2026-06-01T10:00:00Z"),
        },
      ],
    });
    prisma.solicitud.findUnique.mockResolvedValue(solicitud);

    const res = await request(app).get(`/api/solicitudes/track/${solicitud.codigo}`);

    expect(res.status).toBe(200);
    expect(res.body.codigo).toBe(solicitud.codigo);
    expect(res.body.estado).toBe("RECIBIDA");
    expect(res.body).not.toHaveProperty("emailSolicitante");
    expect(res.body.historial[0]).not.toHaveProperty("usuario");
    expect(res.body.historial[0]).not.toHaveProperty("comentario");
  });

  it("responde 404 si el código no existe", async () => {
    prisma.solicitud.findUnique.mockResolvedValue(null);

    const res = await request(app).get("/api/solicitudes/track/SOL-2026-999999");

    expect(res.status).toBe(404);
  });
});

describe("rutas /api/admin requieren sesión", () => {
  it("responde 401 sin cookie", async () => {
    const res = await request(app).get("/api/admin/solicitudes");

    expect(res.status).toBe(401);
  });
});

describe("GET /api/admin/solicitudes", () => {
  it("responde 200 con items y total", async () => {
    prisma.solicitud.findMany.mockResolvedValue([solicitudBase()]);
    prisma.solicitud.count.mockResolvedValue(1);

    const res = await request(app)
      .get("/api/admin/solicitudes?estado=RECIBIDA&page=1")
      .set("Cookie", cookieAdmin);

    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.total).toBe(1);
  });

  it("acota page y pageSize negativos en vez de fallar", async () => {
    prisma.solicitud.findMany.mockResolvedValue([]);
    prisma.solicitud.count.mockResolvedValue(0);

    const res = await request(app)
      .get("/api/admin/solicitudes?page=-5&pageSize=-3")
      .set("Cookie", cookieAdmin);

    expect(res.status).toBe(200);
    expect(res.body.page).toBe(1);
    expect(res.body.pageSize).toBe(1);
  });
});

describe("PATCH /api/admin/solicitudes/:id/estado", () => {
  it("permite RECIBIDA → EN_PROCESO y registra el historial con autor", async () => {
    prisma.solicitud.findUnique
      .mockResolvedValueOnce(solicitudBase())
      .mockResolvedValueOnce(solicitudBase({ estado: "EN_PROCESO" }));
    prisma.solicitud.updateMany.mockResolvedValue({ count: 1 });
    prisma.historialEstado.create.mockResolvedValue({});

    const res = await request(app)
      .patch("/api/admin/solicitudes/123/estado")
      .set("Cookie", cookieAdmin)
      .send({ estadoNuevo: "EN_PROCESO", comentario: "Asignado a soporte" });

    expect(res.status).toBe(200);
    expect(res.body.estado).toBe("EN_PROCESO");

    const updateMany = prisma.solicitud.updateMany.mock.calls[0][0].where;
    expect(updateMany).toMatchObject({ id: 123, estado: "RECIBIDA" });

    const historial = prisma.historialEstado.create.mock.calls[0][0].data;
    expect(historial).toMatchObject({
      solicitudId: 123,
      estadoAnterior: "RECIBIDA",
      estadoNuevo: "EN_PROCESO",
      usuarioId: 1,
      comentario: "Asignado a soporte",
    });
  });

  it("responde 409 en transición ilegal RECIBIDA → RESUELTA", async () => {
    prisma.solicitud.findUnique.mockResolvedValue(solicitudBase());

    const res = await request(app)
      .patch("/api/admin/solicitudes/123/estado")
      .set("Cookie", cookieAdmin)
      .send({ estadoNuevo: "RESUELTA" });

    expect(res.status).toBe(409);
    expect(prisma.historialEstado.create).not.toHaveBeenCalled();
  });

  it("responde 409 si la solicitud ya está en estado final", async () => {
    prisma.solicitud.findUnique.mockResolvedValue(solicitudBase({ estado: "RECHAZADA" }));

    const res = await request(app)
      .patch("/api/admin/solicitudes/123/estado")
      .set("Cookie", cookieAdmin)
      .send({ estadoNuevo: "EN_PROCESO" });

    expect(res.status).toBe(409);
  });

  it("responde 409 si otro agente modificó el estado primero (carrera)", async () => {
    prisma.solicitud.findUnique.mockResolvedValue(solicitudBase());
    prisma.solicitud.updateMany.mockResolvedValue({ count: 0 });

    const res = await request(app)
      .patch("/api/admin/solicitudes/123/estado")
      .set("Cookie", cookieAdmin)
      .send({ estadoNuevo: "EN_PROCESO" });

    expect(res.status).toBe(409);
    expect(prisma.historialEstado.create).not.toHaveBeenCalled();
  });

  it("responde 401 sin sesión", async () => {
    const res = await request(app)
      .patch("/api/admin/solicitudes/123/estado")
      .send({ estadoNuevo: "EN_PROCESO" });

    expect(res.status).toBe(401);
  });
});

describe("POST /api/admin/usuarios", () => {
  it("responde 403 para rol AGENTE", async () => {
    const cookieAgente = `token=${jwt.sign({ sub: 2, rol: "AGENTE" }, process.env.JWT_SECRET, { expiresIn: "1h" })}`;
    prisma.usuario.findUnique.mockResolvedValue({
      ...adminUser,
      id: 2,
      rol: "AGENTE",
    });

    const res = await request(app)
      .post("/api/admin/usuarios")
      .set("Cookie", cookieAgente)
      .send({ email: "nuevo@test.com", password: "Secreta123", nombre: "Nuevo", rol: "AGENTE" });

    expect(res.status).toBe(403);
    expect(prisma.usuario.create).not.toHaveBeenCalled();
  });

  it("responde 409 si el email ya existe al momento de crear (carrera)", async () => {
    prisma.usuario.findUnique
      .mockResolvedValueOnce(adminUser)
      .mockResolvedValueOnce(null);
    prisma.usuario.create.mockRejectedValue(Object.assign(new Error("Unique"), { code: "P2002" }));

    const res = await request(app)
      .post("/api/admin/usuarios")
      .set("Cookie", cookieAdmin)
      .send({ email: "duplicado@test.com", password: "Secreta123", nombre: "Dup", rol: "AGENTE" });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("EMAIL_TAKEN");
  });
});

describe("GET /api/admin/stats", () => {
  it("responde 200 con agregaciones para recharts", async () => {
    prisma.solicitud.groupBy
      .mockResolvedValueOnce([{ estado: "RECIBIDA", _count: { _all: 3 } }])
      .mockResolvedValueOnce([{ categoria: "HARDWARE", _count: { _all: 2 } }]);
    prisma.solicitud.findMany.mockResolvedValue([
      { createdAt: new Date("2026-06-01T10:00:00Z") },
      { createdAt: new Date("2026-06-15T10:00:00Z") },
    ]);

    const res = await request(app).get("/api/admin/stats").set("Cookie", cookieAdmin);

    expect(res.status).toBe(200);
    expect(res.body.porEstado[0]).toMatchObject({ estado: "RECIBIDA", total: 3 });
    expect(res.body.porCategoria[0]).toMatchObject({ categoria: "HARDWARE", total: 2 });
    expect(res.body.porMes[0]).toMatchObject({ mes: "2026-06", total: 2 });
  });
});
