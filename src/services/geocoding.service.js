"use strict";

/**
 * Servicio de Geocodificación — Open-Meteo Geocoding API.
 *
 * Responsabilidad única: traducir un nombre de ciudad a sus coordenadas
 * geográficas (latitud y longitud) consultando la API gratuita de Open-Meteo.
 *
 * Endpoint utilizado:
 *   GET https://geocoding-api.open-meteo.com/v1/search
 *   Parámetros: name, count, language, format
 *
 * Manejo de errores:
 *   - 404 si no se encuentra ninguna ciudad con ese nombre.
 *   - 504 si la solicitud externa supera el timeout configurado.
 *   - 502 si la API externa devuelve un código de error HTTP.
 *   - 503 si no hay conectividad de red.
 *
 * @module services/geocoding.service
 */

const axios = require("axios");
const config = require("../config/config");
const ApiError = require("../utils/ApiError");

/**
 * Busca una ciudad por nombre y retorna los resultados de geocodificación.
 *
 * @param {string} cityName - Nombre de la ciudad a buscar (mínimo 2 caracteres).
 * @param {number} [count=5] - Número máximo de resultados a retornar (1-100).
 * @returns {Promise<Object[]>} Array de objetos con datos geográficos de cada
 *   coincidencia: { name, latitude, longitude, elevation, timezone, country,
 *   country_code, admin1, population, ... }
 * @throws {ApiError} Si la ciudad no se encuentra o la API externa falla.
 */
async function getCoordinates(cityName, count = 5) {
  try {
    const response = await axios.get(config.geocodingApiUrl, {
      params: {
        name: cityName,
        count,
        language: "es", // Respuestas de nombre de país/región en español
        format: "json",
      },
      timeout: config.externalApiTimeoutMs,
    });

    const { results } = response.data;

    // La API devuelve un objeto con "results: []" cuando no hay coincidencias
    if (!results || results.length === 0) {
      throw new ApiError(
        404,
        `No se encontró ninguna ciudad con el nombre "${cityName}". ` +
          "Verifica la ortografía e intenta de nuevo.",
      );
    }

    return results;
  } catch (error) {
    // Re-lanzar ApiErrors sin modificar (ya tienen el formato correcto)
    if (error instanceof ApiError) throw error;

    // Timeout de la solicitud (axios ECONNABORTED / ETIMEDOUT)
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      throw new ApiError(
        504,
        "La solicitud a la API de geocodificación tardó demasiado. " +
          "Intente de nuevo más tarde.",
      );
    }

    // La API externa respondió con un código de error HTTP (4xx / 5xx)
    if (error.response) {
      const reason = error.response.data?.reason || "Error desconocido";
      throw new ApiError(
        502,
        `La API de geocodificación devolvió un error: ${reason}`,
      );
    }

    // Error de red: no se pudo establecer conexión (DNS, firewall, etc.)
    throw new ApiError(
      503,
      "No se pudo conectar con la API de geocodificación. " +
        "Verifique su conexión a internet.",
    );
  }
}

module.exports = { getCoordinates };
