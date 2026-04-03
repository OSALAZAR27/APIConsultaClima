"use strict";

/**
 * Manejador global de errores de Express.
 *
 * Express identifica los manejadores de error por su firma de 4 parámetros
 * (err, req, res, next). Este middleware DEBE registrarse como el ÚLTIMO en
 * app.js para capturar todos los errores que propaguen con next(error).
 *
 * Lógica de clasificación:
 *   - ApiError con isOperational = true → el error fue lanzado intencionalmente
 *     (ciudad no encontrada, parámetro inválido, API externa caída). Se expone
 *     el mensaje al cliente con el statusCode correcto.
 *   - Cualquier otro error → fallo inesperado del sistema (bug). Se registra
 *     en consola para diagnóstico y se devuelve un 500 genérico al cliente,
 *     sin revelar detalles internos.
 *
 * @module middleware/errorHandler
 */

const ApiError = require("../utils/ApiError");

/**
 * Middleware de manejo global de errores.
 *
 * @param {Error}                          err  - El error capturado.
 * @param {import('express').Request}      req  - Objeto de solicitud HTTP.
 * @param {import('express').Response}     res  - Objeto de respuesta HTTP.
 * @param {import('express').NextFunction} next - Función next (requerida para
 *   que Express reconozca este middleware como handler de errores, aunque no
 *   se llame explícitamente).
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  // ── Error operacional conocido ──────────────────────────────────────────────
  // Fue lanzado intencionalmente por la app (ApiError.isOperational = true).
  // Es seguro exponer el mensaje al cliente.
  if (err instanceof ApiError && err.isOperational) {
    return res.status(err.statusCode).json({
      success: false,
      error: {
        status: err.statusCode,
        message: err.message,
      },
    });
  }

  // ── Error inesperado del sistema ────────────────────────────────────────────
  // Bug, error de programación, excepción no controlada, etc.
  // Se registra el stack trace para el equipo de desarrollo y se devuelve
  // un mensaje genérico al cliente (sin revelar detalles internos).
  console.error("[ERROR NO CONTROLADO]", err.stack || err);

  return res.status(500).json({
    success: false,
    error: {
      status: 500,
      message:
        "Ocurrió un error interno en el servidor. " +
        "Por favor, intente de nuevo más tarde.",
    },
  });
};

module.exports = errorHandler;
