/**
 * DICCIONARIO DE PRESENTACIÓN: enums del dominio (que viajan en inglés
 * mayúsculo desde la API) → texto legible en la UI. Centralizarlo acá
 * evita que "EN_PROSCESO" mal escrito aparezca en tres componentes.
 */
export const ETIQUETAS_ESTADO = {
  RECIBIDA: "Recibida",
  EN_PROCESO: "En proceso",
  RESUELTA: "Resuelta",
  RECHAZADA: "Rechazada",
};

export const ETIQUETAS_CATEGORIA = {
  ACCESO_USUARIOS: "Acceso/usuarios",
  HARDWARE: "Hardware",
  SOFTWARE: "Software",
  RED_INTERNET: "Red/Internet",
  IMPRESORAS: "Impresoras",
};

export const ETIQUETAS_PRIORIDAD = {
  BAJA: "Baja",
  MEDIA: "Media",
  ALTA: "Alta",
};

export function fechaLegible(fecha) {
  return new Date(fecha).toLocaleString("es-ES", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}
