"use strict";

/**
 * Servicio Meteorológico — Open-Meteo Weather Forecast API.
 *
 * Funciones expuestas:
 *   - getCurrentWeather  → datos del tiempo en el momento actual.
 *   - getDailyForecast   → pronóstico hora a hora agregado por día (1-16 días).
 *
 * Endpoint utilizado:
 *   GET https://api.open-meteo.com/v1/forecast
 *   Parámetros principales: latitude, longitude, current | daily, timezone,
 *     wind_speed_unit, precipitation_unit, temperature_unit, forecast_days
 *
 * Variables solicitadas (parámetro `current`):
 *   Temperatura, sensación térmica, humedad relativa, precipitación, lluvia,
 *   chubascos, nieve, código WMO, cobertura de nubes, presión (MSL y sup.),
 *   velocidad, dirección y ráfagas del viento, indicador de día/noche.
 *
 * Variables solicitadas (parámetro `daily`):
 *   Temperatura máx/mín, sensación térmica máx/mín, precipitación acumulada,
 *   lluvia, nieve, probabilidad de precipitación, viento máx, ráfagas máx,
 *   dirección dominante del viento, amanecer, anochecer, índice UV, código WMO.
 *
 * Manejo de errores:
 *   - 504 si la solicitud externa supera el timeout configurado.
 *   - 502 si la API externa devuelve un código de error HTTP.
 *   - 503 si no hay conectividad de red.
 *
 * @module services/weather.service
 */

const axios = require("axios");
const config = require("../config/config");
const ApiError = require("../utils/ApiError");

/**
 * Variables meteorológicas actuales que se solicitan a la API.
 * Se consolidan aquí para mantener un único punto de cambio si se quieren
 * añadir o quitar variables en el futuro.
 *
 * @constant {string}
 */
const CURRENT_VARIABLES = [
  "temperature_2m", // Temperatura a 2 m del suelo (°C)
  "relative_humidity_2m", // Humedad relativa (%)
  "apparent_temperature", // Sensación térmica (°C)
  "is_day", // 1 = es de día, 0 = es de noche
  "precipitation", // Precipitación total última hora (mm)
  "rain", // Lluvia última hora (mm)
  "showers", // Chubascos última hora (mm)
  "snowfall", // Nieve última hora (cm)
  "weather_code", // Código WMO del estado del tiempo
  "cloud_cover", // Cobertura total de nubes (%)
  "pressure_msl", // Presión al nivel del mar (hPa)
  "surface_pressure", // Presión superficial (hPa)
  "wind_speed_10m", // Velocidad del viento a 10 m (km/h)
  "wind_direction_10m", // Dirección del viento a 10 m (°)
  "wind_gusts_10m", // Ráfagas de viento máx. (km/h)
].join(",");

/**
 * Obtiene los datos meteorológicos actuales para una ubicación geográfica.
 *
 * @param {number} latitude   - Latitud WGS84 de la ubicación.
 * @param {number} longitude  - Longitud WGS84 de la ubicación.
 * @param {string} [timezone='auto'] - Zona horaria ('auto' la detecta desde
 *   las coordenadas). Ver https://en.wikipedia.org/wiki/List_of_tz_database_time_zones
 * @returns {Promise<{current: Object, current_units: Object, meta: Object}>}
 *   - `current`: valores meteorológicos actuales.
 *   - `current_units`: unidades de medida de cada variable.
 *   - `meta`: objeto completo de respuesta de la API (incluye timezone, etc.).
 * @throws {ApiError} Si la API externa falla o no devuelve datos válidos.
 */
async function getCurrentWeather(latitude, longitude, timezone = "auto") {
  try {
    const response = await axios.get(config.weatherApiUrl, {
      params: {
        latitude,
        longitude,
        current: CURRENT_VARIABLES,
        timezone,
        wind_speed_unit: "kmh", // km/h para velocidad del viento
        precipitation_unit: "mm", // milímetros para precipitación
        temperature_unit: "celsius", // grados Celsius para temperatura
      },
      timeout: config.externalApiTimeoutMs,
    });

    const { current, current_units } = response.data;

    // Validar que la respuesta contiene el objeto "current" esperado
    if (!current) {
      throw new ApiError(
        502,
        "La API meteorológica respondió correctamente pero no incluyó " +
          "datos del tiempo actual.",
      );
    }

    return {
      current,
      current_units,
      meta: response.data,
    };
  } catch (error) {
    // Re-lanzar ApiErrors propios sin modificar
    if (error instanceof ApiError) throw error;

    // Timeout de la solicitud
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      throw new ApiError(
        504,
        "La solicitud a la API meteorológica tardó demasiado. " +
          "Intente de nuevo más tarde.",
      );
    }

    // La API externa respondió con error HTTP
    if (error.response) {
      const reason = error.response.data?.reason || "Error desconocido";
      throw new ApiError(
        502,
        `La API meteorológica devolvió un error: ${reason}`,
      );
    }

    // Error de red sin respuesta
    throw new ApiError(
      503,
      "No se pudo conectar con la API meteorológica. " +
        "Verifique su conexión a internet.",
    );
  }
}

/**
 * Variables diarias que se solicitan a la API para el pronóstico.
 * Open-Meteo las devuelve como arrays paralelos (un valor por día),
 * que el controlador luego zipa en objetos por día.
 *
 * @constant {string}
 */
const DAILY_VARIABLES = [
  "weather_code", // Código WMO del día (peor condición)
  "temperature_2m_max", // Temperatura máxima del día (°C)
  "temperature_2m_min", // Temperatura mínima del día (°C)
  "apparent_temperature_max", // Sensación térmica máxima (°C)
  "apparent_temperature_min", // Sensación térmica mínima (°C)
  "precipitation_sum", // Precipitación total del día (mm)
  "rain_sum", // Lluvia total del día (mm)
  "snowfall_sum", // Nieve total del día (cm)
  "precipitation_probability_max", // Probabilidad máxima de precipitación (%)
  "wind_speed_10m_max", // Velocidad máxima del viento (km/h)
  "wind_gusts_10m_max", // Ráfagas máximas de viento (km/h)
  "wind_direction_10m_dominant", // Dirección dominante del viento (°)
  "sunrise", // Hora del amanecer (ISO 8601)
  "sunset", // Hora del anochecer (ISO 8601)
  "uv_index_max", // Índice UV máximo del día
].join(",");

/**
 * Obtiene el pronóstico meteorológico diario para una ubicación geográfica.
 *
 * Open-Meteo devuelve los datos diarios como arrays paralelos (un valor por
 * día por variable). Este servicio los retorna tal cual; el controlador se
 * encarga de transformarlos en un array de objetos por día.
 *
 * @param {number} latitude   - Latitud WGS84 de la ubicación.
 * @param {number} longitude  - Longitud WGS84 de la ubicación.
 * @param {string} [timezone='auto'] - Zona horaria de la ubicación.
 * @param {number} [days=7]   - Número de días a pronosticar (1-16).
 * @returns {Promise<{daily: Object, daily_units: Object, meta: Object}>}
 *   - `daily`: arrays paralelos con los valores de cada variable por día.
 *   - `daily_units`: unidades de medida de cada variable.
 *   - `meta`: objeto completo de respuesta (incluye timezone, elevation, etc.).
 * @throws {ApiError} Si la API externa falla o no devuelve datos válidos.
 */
async function getDailyForecast(
  latitude,
  longitude,
  timezone = "auto",
  days = 7,
) {
  try {
    const response = await axios.get(config.weatherApiUrl, {
      params: {
        latitude,
        longitude,
        daily: DAILY_VARIABLES,
        timezone,
        forecast_days: days,
        wind_speed_unit: "kmh",
        precipitation_unit: "mm",
        temperature_unit: "celsius",
      },
      timeout: config.externalApiTimeoutMs,
    });

    const { daily, daily_units } = response.data;

    // Validar que la respuesta contiene el objeto "daily" esperado
    if (!daily || !daily.time || daily.time.length === 0) {
      throw new ApiError(
        502,
        "La API meteorológica respondió correctamente pero no incluyó " +
          "datos del pronóstico diario.",
      );
    }

    return {
      daily,
      daily_units,
      meta: response.data,
    };
  } catch (error) {
    // Re-lanzar ApiErrors propios sin modificar
    if (error instanceof ApiError) throw error;

    // Timeout de la solicitud
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      throw new ApiError(
        504,
        "La solicitud a la API meteorológica tardó demasiado. " +
          "Intente de nuevo más tarde.",
      );
    }

    // La API externa respondió con error HTTP
    if (error.response) {
      const reason = error.response.data?.reason || "Error desconocido";
      throw new ApiError(
        502,
        `La API meteorológica devolvió un error: ${reason}`,
      );
    }

    // Error de red sin respuesta
    throw new ApiError(
      503,
      "No se pudo conectar con la API meteorológica. " +
        "Verifique su conexión a internet.",
    );
  }
}

module.exports = { getCurrentWeather, getDailyForecast };
