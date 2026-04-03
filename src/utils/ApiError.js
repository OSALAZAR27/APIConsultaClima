"use strict";

/**
 * Clase personalizada de error para la API.
 *
 * Extiende el Error nativo de JavaScript añadiendo dos propiedades:
 *  - `statusCode`: código de estado HTTP que se enviará al cliente.
 *  - `isOperational`: distingue errores esperados (operacionales, p.ej. ciudad
 *    no encontrada) de errores inesperados del sistema (bugs). Solo los
 *    operacionales exponen su mensaje al cliente; los demás devuelven 500 genérico.
 *
 * @example
 * throw new ApiError(404, 'Ciudad no encontrada.');
 * throw new ApiError(502, 'Error al conectar con la API externa.', true);
 */
class ApiError extends Error {
  /**
   * @param {number} statusCode   - Código de estado HTTP (ej. 400, 404, 502).
   * @param {string} message      - Mensaje descriptivo del error.
   * @param {boolean} [isOperational=true] - true = error esperado, false = bug.
   */
  constructor(statusCode, message, isOperational = true) {
    super(message);

    this.statusCode = statusCode;
    this.isOperational = isOperational;

    // Mantiene el stack trace correcto en V8 (Node.js / Chrome)
    Error.captureStackTrace(this, this.constructor);

    // Nombra la clase en el stack trace para facilitar el debugging
    this.name = this.constructor.name;
  }
}

module.exports = ApiError;
