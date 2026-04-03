"use strict";

/**
 * Controlador de datos meteorológicos.
 *
 * Capa de negocio que orquesta los servicios externos y construye la
 * respuesta final para el cliente. Cada función corresponde a un endpoint
 * de la API y sigue el patrón try/catch → next(error) para delegar el
 * manejo de errores al middleware global.
 *
 * Funciones expuestas:
 *   - getWeather    → GET /api/weather?city=...
 *   - geocodeCity   → GET /api/weather/geocode?city=...
 *   - getForecast   → GET /api/weather/forecast?city=...&days=...
 *
 * @module controllers/weather.controller
 */

const { getCoordinates } = require("../services/geocoding.service");
const {
  getCurrentWeather,
  getDailyForecast,
} = require("../services/weather.service");
const { getWmoDescription } = require("../utils/wmoInterpretation");

/**
 * Obtiene el clima actual de una ciudad combinando geocodificación y
 * datos meteorológicos en una única respuesta enriquecida.
 *
 * Flujo:
 *   1. Lee el parámetro `city` (ya validado y sanitizado por el middleware).
 *   2. Llama al servicio de geocodificación → obtiene el primer resultado.
 *   3. Llama al servicio meteorológico con lat/lon → obtiene el clima actual.
 *   4. Enriquece el código WMO con su descripción textual en español.
 *   5. Construye y devuelve el objeto de respuesta estructurado.
 *
 * @param {import('express').Request}      req
 * @param {import('express').Response}     res
 * @param {import('express').NextFunction} next
 */
async function getWeather(req, res, next) {
  try {
    const { city } = req.query;

    // ── Paso 1: Geocodificación ─────────────────────────────────────────────
    // count=1: solo necesitamos la primera coincidencia (la más relevante)
    const geoResults = await getCoordinates(city, 1);
    const location = geoResults[0];

    // ── Paso 2: Datos meteorológicos actuales ───────────────────────────────
    // Usamos la zona horaria de la ciudad para que la hora del reporte sea local
    const { current, current_units, meta } = await getCurrentWeather(
      location.latitude,
      location.longitude,
      location.timezone,
    );

    // ── Paso 3: Enriquecer código WMO ───────────────────────────────────────
    const wmoCode = current.weather_code;
    const descripcionTiempo = getWmoDescription(wmoCode);

    // ── Paso 4: Construir respuesta ─────────────────────────────────────────
    const respuesta = {
      success: true,
      data: {
        /** Información geográfica de la ciudad encontrada. */
        ciudad: {
          nombre: location.name,
          pais: location.country || "Desconocido",
          codigo_pais: location.country_code,
          latitud: location.latitude,
          longitud: location.longitude,
          elevacion_m: location.elevation,
          zona_horaria: meta.timezone,
          abreviacion_zona_horaria: meta.timezone_abbreviation,
        },

        /** Variables meteorológicas actuales. */
        clima_actual: {
          hora: current.time,
          temperatura_c: current.temperature_2m,
          sensacion_termica_c: current.apparent_temperature,
          humedad_relativa_pct: current.relative_humidity_2m,
          es_de_dia: current.is_day === 1,
          precipitacion_mm: current.precipitation,
          lluvia_mm: current.rain,
          chubascos_mm: current.showers,
          nieve_cm: current.snowfall,
          cobertura_nubes_pct: current.cloud_cover,
          presion_nivel_mar_hpa: current.pressure_msl,
          presion_superficial_hpa: current.surface_pressure,
          viento_velocidad_kmh: current.wind_speed_10m,
          viento_direccion_grados: current.wind_direction_10m,
          viento_rafagas_kmh: current.wind_gusts_10m,
          codigo_wmo: wmoCode,
          descripcion_tiempo: descripcionTiempo,
        },

        /** Unidades de medida correspondientes a cada variable. */
        unidades: {
          temperatura: current_units.temperature_2m,
          sensacion_termica: current_units.apparent_temperature,
          humedad: current_units.relative_humidity_2m,
          precipitacion: current_units.precipitation,
          lluvia: current_units.rain,
          nieve: current_units.snowfall,
          viento: current_units.wind_speed_10m,
          rafagas: current_units.wind_gusts_10m,
          presion: current_units.pressure_msl,
          cobertura_nubes: current_units.cloud_cover,
        },
      },
    };

    return res.status(200).json(respuesta);
  } catch (error) {
    // Delega al manejador global de errores (errorHandler.js)
    return next(error);
  }
}

/**
 * Retorna los resultados de geocodificación para un nombre de ciudad.
 *
 * Devuelve hasta 5 coincidencias ordenadas por relevancia, lo que permite
 * al cliente verificar qué ciudad específica se seleccionaría cuando hay
 * homónimos en distintos países (ej. "Springfield").
 *
 * @param {import('express').Request}      req
 * @param {import('express').Response}     res
 * @param {import('express').NextFunction} next
 */
async function geocodeCity(req, res, next) {
  try {
    const { city } = req.query;

    // count=5: retorna hasta 5 coincidencias para que el cliente pueda elegir
    const results = await getCoordinates(city, 5);

    const respuesta = {
      success: true,
      data: {
        ciudad_buscada: city,
        total_resultados: results.length,
        resultados: results.map((loc) => ({
          nombre: loc.name,
          pais: loc.country || "Desconocido",
          codigo_pais: loc.country_code,
          latitud: loc.latitude,
          longitud: loc.longitude,
          elevacion_m: loc.elevation,
          zona_horaria: loc.timezone,
          poblacion: loc.population ?? null,
          region: loc.admin1 ?? null,
        })),
      },
    };

    return res.status(200).json(respuesta);
  } catch (error) {
    return next(error);
  }
}

/**
 * Obtiene el pronóstico meteorológico diario para una ciudad.
 *
 * Flujo:
 *   1. Lee `city` (validado) y `days` (opcional, por defecto 7) del query.
 *   2. Geocodifica la ciudad → obtiene coordenadas y zona horaria.
 *   3. Llama al servicio de pronóstico diario → arrays paralelos por variable.
 *   4. Transforma los arrays en un array de objetos por día, enriqueciendo
 *      cada uno con la descripción WMO en español.
 *   5. Construye y devuelve la respuesta estructurada.
 *
 * @param {import('express').Request}      req
 * @param {import('express').Response}     res
 * @param {import('express').NextFunction} next
 */
async function getForecast(req, res, next) {
  try {
    const { city } = req.query;
    // `days` viene como string desde la query; se parsea a entero.
    // Si no se proporciona, el middleware de validación ya garantiza que
    // el valor por defecto (7) se aplica correctamente.
    const days = req.query.days ? parseInt(req.query.days, 10) : 7;

    // ── Paso 1: Geocodificación ─────────────────────────────────────────────
    const geoResults = await getCoordinates(city, 1);
    const location = geoResults[0];

    // ── Paso 2: Pronóstico diario ───────────────────────────────────────────
    const { daily, daily_units, meta } = await getDailyForecast(
      location.latitude,
      location.longitude,
      location.timezone,
      days,
    );

    // ── Paso 3: Transformar arrays paralelos → array de objetos por día ─────
    // Open-Meteo devuelve { time: [d1, d2,...], temperature_2m_max: [v1, v2,...] }
    // Lo convertimos en [{ fecha: d1, temperatura_max: v1, ... }, ...]
    const pronostico = daily.time.map((fecha, i) => ({
      fecha,
      descripcion_tiempo: getWmoDescription(daily.weather_code[i]),
      codigo_wmo: daily.weather_code[i],
      temperatura_max_c: daily.temperature_2m_max[i],
      temperatura_min_c: daily.temperature_2m_min[i],
      sensacion_termica_max_c: daily.apparent_temperature_max[i],
      sensacion_termica_min_c: daily.apparent_temperature_min[i],
      precipitacion_total_mm: daily.precipitation_sum[i],
      lluvia_total_mm: daily.rain_sum[i],
      nieve_total_cm: daily.snowfall_sum[i],
      probabilidad_precipitacion_pct: daily.precipitation_probability_max[i],
      viento_max_kmh: daily.wind_speed_10m_max[i],
      rafagas_max_kmh: daily.wind_gusts_10m_max[i],
      viento_direccion_dominante: daily.wind_direction_10m_dominant[i],
      amanecer: daily.sunrise[i],
      anochecer: daily.sunset[i],
      uv_index_max: daily.uv_index_max[i],
    }));

    // ── Paso 4: Construir respuesta ─────────────────────────────────────────
    const respuesta = {
      success: true,
      data: {
        /** Información geográfica de la ciudad. */
        ciudad: {
          nombre: location.name,
          pais: location.country || "Desconocido",
          codigo_pais: location.country_code,
          latitud: location.latitude,
          longitud: location.longitude,
          elevacion_m: location.elevation,
          zona_horaria: meta.timezone,
          abreviacion_zona_horaria: meta.timezone_abbreviation,
        },

        /** Metadatos del pronóstico. */
        pronostico_meta: {
          dias_solicitados: days,
          dias_retornados: pronostico.length,
          desde: pronostico[0]?.fecha,
          hasta: pronostico[pronostico.length - 1]?.fecha,
        },

        /** Pronóstico diario — un objeto por día. */
        pronostico,

        /** Unidades de medida de cada variable. */
        unidades: {
          temperatura: daily_units.temperature_2m_max,
          precipitacion: daily_units.precipitation_sum,
          lluvia: daily_units.rain_sum,
          nieve: daily_units.snowfall_sum,
          probabilidad_precip: daily_units.precipitation_probability_max,
          viento: daily_units.wind_speed_10m_max,
          rafagas: daily_units.wind_gusts_10m_max,
          uv_index: daily_units.uv_index_max,
        },
      },
    };

    return res.status(200).json(respuesta);
  } catch (error) {
    return next(error);
  }
}

module.exports = { getWeather, geocodeCity, getForecast };
