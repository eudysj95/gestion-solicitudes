/**
 * Reglas de validación de solicitudes (borde de la API).
 * Los enums de categoría/prioridad/estado se listan ACÁ para rechazar
 * valores fuera de catálogo antes de tocar la BD; en el schema.prisma
 * vuelven a estar como tipos enum de la base (doble barrido).
 */
import { body } from "express-validator";

const CATEGORIAS = ["ACCESO_USUARIOS", "HARDWARE", "SOFTWARE", "RED_INTERNET", "IMPRESORAS"];
const PRIORIDADES = ["BAJA", "MEDIA", "ALTA"];
const ESTADOS = ["RECIBIDA", "EN_PROCESO", "RESUELTA", "RECHAZADA"];

export const crearSolicitudRules = [
  body("titulo")
    .trim()
    .isLength({ min: 3, max: 120 })
    .withMessage("El título debe tener entre 3 y 120 caracteres"),
  body("descripcion")
    .trim()
    .isLength({ min: 5, max: 2000 })
    .withMessage("La descripción debe tener entre 5 y 2000 caracteres"),
  body("categoria").isIn(CATEGORIAS).withMessage("Categoría inválida"),
  body("prioridad").optional().isIn(PRIORIDADES).withMessage("Prioridad inválida"),
  body("nombreSolicitante")
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage("Nombre de solicitante inválido"),
  body("emailSolicitante")
    .trim()
    .isEmail()
    .withMessage("Email inválido")
    .customSanitizer((value) => value.toLowerCase()),
];

export const cambiarEstadoRules = [
  body("estadoNuevo").isIn(ESTADOS).withMessage("Estado inválido"),
  body("comentario").optional().trim().isLength({ max: 500 }).withMessage("Máximo 500 caracteres"),
];

export const asignacionRules = [
  body("usuarioAsignadoId")
    .custom((value) => value === null || Number.isInteger(value))
    .withMessage("usuarioAsignadoId debe ser un entero o null"),
];
