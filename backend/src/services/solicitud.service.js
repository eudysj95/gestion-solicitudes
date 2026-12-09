/**
 * SERVICIO DE SOLICITUDES — EL CORAZÓN DEL DOMINIO
 *
 * Aquí vive toda la regla de negocio de la mesa de ayuda:
 *   - máquina de estados (TRANSICIONES_VALIDAS)
 *   - código de seguimiento derivado de la PK (generarCodigo)
 *   - historial auditado en la MISMA transacción que el cambio
 *   - compare-and-set contra concurrencia entre agentes
 *   - listado paginado/filtrado server-side
 *
 * Los controllers solo traducen HTTP ↔ llamadas a este módulo; nada de
 * reglas de negocio vive fuera de aquí (ni en la UI, ni en Express).
 */
import { prisma } from "../db.js";
import { NotFoundError, ConflictError } from "../errors.js";

/**
 * MÁQUINA DE ESTADOS EXPLÍCITA (fuente única de verdad del backend).
 * RESUELTA y RECHAZADA son estados finales (lista vacía = sin salida).
 * La UI replica este mapa solo para ocultar opciones inválidas: la
 * autoridad real es ACÁ — cualquier petición armada a mano que viole
 * la máquina recibe 409 INVALID_TRANSITION.
 */
export const TRANSICIONES_VALIDAS = {
  RECIBIDA: ["EN_PROCESO", "RECHAZADA"],
  EN_PROCESO: ["RESUELTA", "RECHAZADA"],
  RESUELTA: [],
  RECHAZADA: [],
};

// Correlativo derivado de la clave primaria: no necesita tabla de
// contadores ni bloqueo, y el UNIQUE de la columna impide duplicados.
// Tradeoff documentado (README + docs/data-model.md): el número es
// secuencial, así que un código conocido permite iterar vecinos — el
// rate limit global y el formato pedido por el reto acotan el riesgo.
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

// Acepta tanto `prisma` como un cliente de transacción (`tx`), por eso el
// detalle se puede leer dentro de cambiarEstado() sin abrir otra conexión.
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
  // Alta en una ÚNICA transacción: la solicitud nace con su código y su
  // primera entrada de historial juntos. Si algo falla a mitad, nada queda
  // a medias (atomicidad) y no puede existir solicitud sin historial.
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

// Listado del panel admin: filtros, búsqueda y paginación resueltos en el
// SERVIDOR (nunca se descargan todas las filas para filtrar en el cliente).
// pageSize se recorta en el controller a un máximo de 100.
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
  // Transición CONCURRENTE-A-SEGURA (compare-and-set):
  // 1. se lee el estado actual,
  // 2. se valida contra la máquina de estados,
  // 3. el UPDATE lleva `where: { id, estado: <estado leído> }` — si otro agente
  //    cambió el estado entre el paso 1 y el 3, el WHERE no matchea,
  //    count === 0 y se responde 409 en vez de pisar el cambio ajeno.
  // El historial se escribe en la MISMA transacción: nunca puede quedar
  // un estado sin su entrada de auditoría.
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
