import { prisma } from "../db.js";
import { NotFoundError, ConflictError } from "../errors.js";

export const TRANSICIONES_VALIDAS = {
  RECIBIDA: ["EN_PROCESO", "RECHAZADA"],
  EN_PROCESO: ["RESUELTA", "RECHAZADA"],
  RESUELTA: [],
  RECHAZADA: [],
};

export function generarCodigo(id, fecha = new Date()) {
  return `SOL-${fecha.getFullYear()}-${String(id).padStart(6, "0")}`;
}

function resumen(solicitud) {
  return {
    id: solicitud.id,
    codigo: solicitud.codigo,
    titulo: solicitud.titulo,
    categoria: solicitud.categoria,
    estado: solicitud.estado,
    prioridad: solicitud.prioridad,
    nombreSolicitante: solicitud.nombreSolicitante,
    emailSolicitante: solicitud.emailSolicitante,
    usuarioAsignado: solicitud.usuarioAsignado
      ? { id: solicitud.usuarioAsignado.id, nombre: solicitud.usuarioAsignado.nombre }
      : null,
    createdAt: solicitud.createdAt,
    updatedAt: solicitud.updatedAt,
  };
}

function historialPublico(h) {
  return {
    estadoAnterior: h.estadoAnterior,
    estadoNuevo: h.estadoNuevo,
    createdAt: h.createdAt,
  };
}

function historialAdmin(h) {
  return {
    id: h.id,
    estadoAnterior: h.estadoAnterior,
    estadoNuevo: h.estadoNuevo,
    comentario: h.comentario,
    usuario: h.usuario ? { id: h.usuario.id, nombre: h.usuario.nombre } : null,
    createdAt: h.createdAt,
  };
}

async function detalleCon(db, id) {
  const solicitud = await db.solicitud.findUnique({
    where: { id },
    include: {
      usuarioAsignado: { select: { id: true, nombre: true } },
      historial: {
        orderBy: { createdAt: "asc" },
        include: { usuario: { select: { id: true, nombre: true } } },
      },
    },
  });
  if (!solicitud) throw new NotFoundError("Solicitud no encontrada");

  return {
    ...resumen(solicitud),
    descripcion: solicitud.descripcion,
    historial: solicitud.historial.map(historialAdmin),
  };
}

export async function crearSolicitud(datos) {
  return prisma.$transaction(async (tx) => {
    const creada = await tx.solicitud.create({
      data: {
        titulo: datos.titulo,
        descripcion: datos.descripcion,
        categoria: datos.categoria,
        prioridad: datos.prioridad || "MEDIA",
        nombreSolicitante: datos.nombreSolicitante,
        emailSolicitante: datos.emailSolicitante,
        estado: "RECIBIDA",
      },
    });

    const codigo = generarCodigo(creada.id);
    const completa = await tx.solicitud.update({
      where: { id: creada.id },
      data: { codigo },
    });

    await tx.historialEstado.create({
      data: {
        solicitudId: creada.id,
        estadoAnterior: null,
        estadoNuevo: "RECIBIDA",
      },
    });

    return {
      codigo: completa.codigo,
      estado: completa.estado,
      createdAt: completa.createdAt,
    };
  });
}

export async function obtenerPublica(codigo) {
  const solicitud = await prisma.solicitud.findUnique({
    where: { codigo },
    include: { historial: { orderBy: { createdAt: "asc" } } },
  });
  if (!solicitud) throw new NotFoundError("Solicitud no encontrada");

  return {
    codigo: solicitud.codigo,
    titulo: solicitud.titulo,
    categoria: solicitud.categoria,
    estado: solicitud.estado,
    prioridad: solicitud.prioridad,
    createdAt: solicitud.createdAt,
    historial: solicitud.historial.map(historialPublico),
  };
}

export async function listarSolicitudes({ estado, categoria, q, page = 1, pageSize = 20 }) {
  const where = {};
  if (estado) where.estado = estado;
  if (categoria) where.categoria = categoria;
  if (q) {
    where.OR = [
      { titulo: { contains: q } },
      { codigo: { contains: q } },
      { emailSolicitante: { contains: q } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.solicitud.findMany({
      where,
      include: { usuarioAsignado: { select: { id: true, nombre: true } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.solicitud.count({ where }),
  ]);

  return { items: items.map(resumen), total, page, pageSize };
}

export async function obtenerDetalle(id) {
  return detalleCon(prisma, id);
}

export async function cambiarEstado(id, estadoNuevo, usuarioId, comentario = null) {
  return prisma.$transaction(async (tx) => {
    const solicitud = await tx.solicitud.findUnique({ where: { id } });
    if (!solicitud) throw new NotFoundError("Solicitud no encontrada");

    const permitidas = TRANSICIONES_VALIDAS[solicitud.estado] || [];
    if (!permitidas.includes(estadoNuevo)) {
      throw new ConflictError(
        `Transición no permitida: ${solicitud.estado} → ${estadoNuevo}`,
        "INVALID_TRANSITION"
      );
    }

    const resultado = await tx.solicitud.updateMany({
      where: { id, estado: solicitud.estado },
      data: { estado: estadoNuevo },
    });
    if (resultado.count === 0) {
      throw new ConflictError(
        "La solicitud fue modificada por otro usuario; recarga e intenta de nuevo",
        "CONCURRENT_MODIFICATION"
      );
    }

    await tx.historialEstado.create({
      data: {
        solicitudId: id,
        estadoAnterior: solicitud.estado,
        estadoNuevo,
        usuarioId,
        comentario,
      },
    });

    return detalleCon(tx, id);
  });
}

export async function asignar(id, usuarioAsignadoId) {
  return prisma.$transaction(async (tx) => {
    const solicitud = await tx.solicitud.findUnique({ where: { id } });
    if (!solicitud) throw new NotFoundError("Solicitud no encontrada");

    if (usuarioAsignadoId !== null && usuarioAsignadoId !== undefined) {
      const agente = await tx.usuario.findUnique({ where: { id: usuarioAsignadoId } });
      if (!agente) throw new NotFoundError("Usuario no encontrado");
    }

    await tx.solicitud.update({
      where: { id },
      data: { usuarioAsignadoId: usuarioAsignadoId ?? null },
    });

    return detalleCon(tx, id);
  });
}

export async function estadisticas() {
  const [porEstado, porCategoria, recientes] = await Promise.all([
    prisma.solicitud.groupBy({ by: ["estado"], _count: { _all: true } }),
    prisma.solicitud.groupBy({ by: ["categoria"], _count: { _all: true } }),
    prisma.solicitud.findMany({ select: { createdAt: true }, orderBy: { createdAt: "asc" } }),
  ]);

  const conteoMes = new Map();
  for (const fila of recientes) {
    const mes = fila.createdAt.toISOString().slice(0, 7);
    conteoMes.set(mes, (conteoMes.get(mes) || 0) + 1);
  }

  return {
    porEstado: porEstado.map((r) => ({ estado: r.estado, total: r._count._all })),
    porCategoria: porCategoria.map((r) => ({ categoria: r.categoria, total: r._count._all })),
    porMes: [...conteoMes.entries()].map(([mes, total]) => ({ mes, total })),
  };
}
