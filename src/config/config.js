"use strict";

/**
 * Módulo de configuración centralizada.
 *
 * Lee las variables de entorno (cargadas por dotenv en server.js) y las
 * expone como un objeto inmutable. Esto evita referencias directas a
 * process.env dispersas en todo el código, facilitando el mantenimiento
 * y los tests.
 *
 * @module config
 */

require("dotenv").config();

const config = Object.freeze({
  /** Puerto en el que el servidor HTTP escuchará las solicitudes. */
  port: Number(process.env.PORT) || 3000,

  /** URL base de la Geocoding API de Open-Meteo. */
  geocodingApiUrl:
    process.env.GEOCODING_API_URL ||
    "https://geocoding-api.open-meteo.com/v1/search",

  /** URL base de la Weather Forecast API de Open-Meteo. */
  weatherApiUrl:
    process.env.WEATHER_API_URL || "https://api.open-meteo.com/v1/forecast",

  /** Configuración del rate limiter. */
  rateLimit: {
    /** Ventana de tiempo en milisegundos (15 minutos). */
    windowMs: 15 * 60 * 1000,
    /** Número máximo de solicitudes por IP dentro de la ventana. */
    max: 100,
  },

  /** Timeout en ms para las llamadas a APIs externas. */
  externalApiTimeoutMs: 8000,
});

module.exports = config;
