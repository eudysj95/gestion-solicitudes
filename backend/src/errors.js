/**
 * JERARQUÍA DE ERRORES DE DOMINIO
 *
 * Los services "lanzan" estas clases (sin saber de HTTP); el errorHandler
 * central las traduce a status + JSON. Cada subclase fija su código de
 * respuesta para que la UI pueda reaccionar (EMAIL_TAKEN, INVALID_TRANSITION…)
 * sin depender del texto del mensaje.
 */
export class AppError extends Error {
  constructor(message, status, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export class AuthError extends AppError {
  constructor(message = "Credenciales inválidas", status = 401, code = "AUTH_FAILED") {
    super(message, status, code);
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Recurso no encontrado") {
    super(message, 404, "NOT_FOUND");
  }
}

export class ConflictError extends AppError {
  constructor(message, code = "CONFLICT") {
    super(message, 409, code);
  }
}
