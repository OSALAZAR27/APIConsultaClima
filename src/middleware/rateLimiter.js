"use strict";

/**
 * Middleware de limitación de tasa de solicitudes (Rate Limiting).
 *
 * Implementa la protección OWASP API Security Top 10 — API4:2023
 * "Unrestricted Resource Consumption". Limita el número de peticiones
 * que una misma dirección IP puede hacer en una ventana de tiempo definida.
 *
 * Configuración:
 *   - Ventana: 15 minutos.
 *   - Límite: 100 solicitudes por IP por ventana.
 *   - Headers estándar RateLimit-* (RFC 6585 / draft-ietf-httpapi-ratelimit-headers).
 *   - Al superar el límite: HTTP 429 con mensaje en JSON.
 *
 * @module middleware/rateLimiter
 */

const rateLimit = require("express-rate-limit");
const config = require("../config/config");

const rateLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs, // 15 minutos en ms
  max: config.rateLimit.max, // 100 solicitudes por ventana por IP

  // Devuelve los headers estándar de rate-limit al cliente
  standardHeaders: true,
  // Desactiva los headers X-RateLimit-* deprecados
  legacyHeaders: false,

  /**
   * Respuesta enviada cuando se supera el límite.
   * Se mantiene el mismo formato de error que el resto de la API.
   */
  message: {
    success: false,
    error: {
      status: 429,
      message:
        "Has superado el límite de solicitudes. " +
        "Por favor, intenta de nuevo en 15 minutos.",
    },
  },

  /**
   * Usa el código de estado estándar 429 Too Many Requests.
   * (Es el valor por defecto en v7, se declara explícitamente para claridad.)
   */
  statusCode: 429,
});

module.exports = rateLimiter;
