/**
 * CONTROLLER DE USUARIOS — protegido en la ruta por requireRole("ADMIN")
 * (ver routes/admin.routes.js). Delega en services/usuario.service.js.
 */
import * as usuarioService from "../services/usuario.service.js";

export async function listar(req, res, next) {
  try {
    res.json({ items: await usuarioService.listarUsuarios() });
  } catch (err) {
    next(err);
  }
}

export async function crear(req, res, next) {
  try {
    res.status(201).json({ user: await usuarioService.crearUsuario(req.body) });
  } catch (err) {
    next(err);
  }
}
