"use strict";

/**
 * Middleware de validación de entrada.
 *
 * Usa `express-validator` (v7) para validar y sanitizar los parámetros de
 * consulta antes de que lleguen al controlador. Esto sigue el principio
 * de "validar en las fronteras del sistema" (OWASP API Security Top 10).
 *
 * Conjuntos de validación expuestos:
 *   - validateCity     → valida solo el parámetro `city`.
 *   - validateForecast → valida `city` + el parámetro opcional `days`.
 *
 * Reglas aplicadas sobre `req.query.city`:
 *   1. Existencia: no puede estar vacío o ausente.
 *   2. Tipo: debe ser una cadena de texto.
 *   3. Longitud: entre 2 y 100 caracteres (tras trim).
 *   4. Sanitización: trim() elimina espacios extremos; escape() previene XSS
 *      encodificando caracteres HTML especiales (<, >, &, ", ').
 *
 * Reglas aplicadas sobre `req.query.days` (solo en validateForecast):
 *   1. Opcional — si no se envía, su ausencia es válida.
 *   2. Si se envía, debe ser un entero.
 *   3. Rango permitido: 1 a 16 (límite de la API de Open-Meteo).
 *   4. Sanitización: toInt() convierte el string a número entero.
 *
 * Si hay errores, responde con HTTP 400 y un JSON estructurado con el detalle
 * de cada campo inválido. De lo contrario, pasa al siguiente handler.
 *
 * @module middleware/validate
 */

const { query, validationResult } = require("express-validator");

/**
 * Array de middleware que se aplica en secuencia:
 *  [0] Regla de validación/sanitización del campo `city`.
 *  [1] Verificador de resultados que responde 400 o llama a next().
 *
 * @type {import('express').RequestHandler[]}
 */
const validateCity = [
  query("city")
    .exists({ checkFalsy: true })
    .withMessage('El parámetro "city" es requerido y no puede estar vacío.')
    .isString()
    .withMessage('El parámetro "city" debe ser una cadena de texto.')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage("El nombre de la ciudad debe tener entre 2 y 100 caracteres.")
    .escape(), // Previene XSS: codifica <, >, &, ", ' como entidades HTML

  /**
   * Comprueba si el paso anterior produjo errores de validación.
   * Si los hay, responde con 400 y los detalles de cada error.
   * Si no, continúa al siguiente middleware/controlador.
   *
   * @param {import('express').Request}  req
   * @param {import('express').Response} res
   * @param {import('express').NextFunction} next
   */
  (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: {
          status: 400,
          message: "Error de validación en los parámetros de la solicitud.",
          detalles: errors.array().map((e) => ({
            campo: e.path,
            mensaje: e.msg,
          })),
        },
      });
    }

    return next();
  },
];

module.exports = { validateCity };

// ── Regla reutilizable para el parámetro `city` ───────────────────────────────
// Se extrae como constante para poder componerla en distintos conjuntos de
// validación sin duplicar la lógica.
const cityRule = query("city")
  .exists({ checkFalsy: true })
  .withMessage('El parámetro "city" es requerido y no puede estar vacío.')
  .isString()
  .withMessage('El parámetro "city" debe ser una cadena de texto.')
  .trim()
  .isLength({ min: 2, max: 100 })
  .withMessage("El nombre de la ciudad debe tener entre 2 y 100 caracteres.")
  .escape();

// ── Regla para el parámetro opcional `days` ───────────────────────────────────
const daysRule = query("days")
  .optional()
  .isInt({ min: 1, max: 16 })
  .withMessage('El parámetro "days" debe ser un número entero entre 1 y 16.')
  .toInt(); // Convierte el string de la query a entero

/**
 * Verificador de resultados compartido.
 * Si hay errores responde 400; si no, llama a next().
 *
 * @type {import('express').RequestHandler}
 */
function checkResults(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: {
        status: 400,
        message: "Error de validación en los parámetros de la solicitud.",
        detalles: errors.array().map((e) => ({
          campo: e.path,
          mensaje: e.msg,
        })),
      },
    });
  }
  return next();
}

/**
 * Validación para el endpoint de pronóstico diario.
 * Aplica las reglas de `city` (requerido) y `days` (opcional, 1-16).
 *
 * @type {import('express').RequestHandler[]}
 */
const validateForecast = [cityRule, daysRule, checkResults];

module.exports = { validateCity, validateForecast };
