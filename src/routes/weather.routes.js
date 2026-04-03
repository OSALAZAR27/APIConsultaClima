"use strict";

/**
 * Rutas del módulo de clima.
 *
 * Define los tres endpoints de la API de consulta de clima:
 *   - GET /api/weather          → clima actual completo de una ciudad
 *   - GET /api/weather/geocode  → solo geocodificación (coordenadas) de una ciudad
 *   - GET /api/weather/forecast → pronóstico diario de 1 a 16 días
 *
 * Cada ruta pasa primero por su middleware de validación correspondiente antes
 * de llegar al controlador. Los comentarios @swagger generan la documentación
 * interactiva disponible en GET /api-docs.
 *
 * @module routes/weather.routes
 */

const express = require("express");
const router = express.Router();

const {
  getWeather,
  geocodeCity,
  getForecast,
} = require("../controllers/weather.controller");
const { validateCity, validateForecast } = require("../middleware/validate");

// ── Definición de Schemas OpenAPI (componentes reutilizables) ─────────────────

/**
 * @swagger
 * components:
 *   schemas:
 *
 *     Ciudad:
 *       type: object
 *       description: Información geográfica de la ciudad encontrada.
 *       properties:
 *         nombre:
 *           type: string
 *           example: Madrid
 *         pais:
 *           type: string
 *           example: España
 *         codigo_pais:
 *           type: string
 *           example: ES
 *         latitud:
 *           type: number
 *           format: float
 *           example: 40.4165
 *         longitud:
 *           type: number
 *           format: float
 *           example: -3.70256
 *         elevacion_m:
 *           type: number
 *           format: float
 *           example: 582
 *         zona_horaria:
 *           type: string
 *           example: Europe/Madrid
 *         abreviacion_zona_horaria:
 *           type: string
 *           example: CET
 *
 *     ClimaActual:
 *       type: object
 *       description: Variables meteorológicas actuales de la ubicación.
 *       properties:
 *         hora:
 *           type: string
 *           format: date-time
 *           description: Hora local del reporte meteorológico.
 *           example: "2026-04-03T14:00"
 *         temperatura_c:
 *           type: number
 *           format: float
 *           description: Temperatura a 2 metros de altura (°C).
 *           example: 18.5
 *         sensacion_termica_c:
 *           type: number
 *           format: float
 *           description: Temperatura aparente o sensación térmica (°C).
 *           example: 16.9
 *         humedad_relativa_pct:
 *           type: integer
 *           description: Humedad relativa (%).
 *           example: 45
 *         es_de_dia:
 *           type: boolean
 *           description: Indica si en este momento es de día en la ubicación.
 *           example: true
 *         precipitacion_mm:
 *           type: number
 *           format: float
 *           description: Precipitación total de la última hora (mm).
 *           example: 0
 *         lluvia_mm:
 *           type: number
 *           format: float
 *           description: Lluvia de la última hora (mm).
 *           example: 0
 *         chubascos_mm:
 *           type: number
 *           format: float
 *           description: Chubascos de la última hora (mm).
 *           example: 0
 *         nieve_cm:
 *           type: number
 *           format: float
 *           description: Nieve de la última hora (cm).
 *           example: 0
 *         cobertura_nubes_pct:
 *           type: integer
 *           description: Cobertura total de nubes (%).
 *           example: 20
 *         presion_nivel_mar_hpa:
 *           type: number
 *           format: float
 *           description: Presión atmosférica al nivel del mar (hPa).
 *           example: 1015.3
 *         presion_superficial_hpa:
 *           type: number
 *           format: float
 *           description: Presión atmosférica en la superficie (hPa).
 *           example: 948.7
 *         viento_velocidad_kmh:
 *           type: number
 *           format: float
 *           description: Velocidad del viento a 10 m de altura (km/h).
 *           example: 12.5
 *         viento_direccion_grados:
 *           type: integer
 *           description: Dirección del viento en grados (0°=Norte, 90°=Este, ...).
 *           example: 270
 *         viento_rafagas_kmh:
 *           type: number
 *           format: float
 *           description: Ráfagas máximas de viento (km/h).
 *           example: 21.6
 *         codigo_wmo:
 *           type: integer
 *           description: Código WMO del estado del tiempo.
 *           example: 1
 *         descripcion_tiempo:
 *           type: string
 *           description: Descripción textual en español del estado del tiempo.
 *           example: Principalmente despejado
 *
 *     UnidadesClima:
 *       type: object
 *       description: Unidades de medida de cada variable meteorológica.
 *       properties:
 *         temperatura:
 *           type: string
 *           example: "°C"
 *         sensacion_termica:
 *           type: string
 *           example: "°C"
 *         humedad:
 *           type: string
 *           example: "%"
 *         precipitacion:
 *           type: string
 *           example: mm
 *         viento:
 *           type: string
 *           example: km/h
 *         rafagas:
 *           type: string
 *           example: km/h
 *         presion:
 *           type: string
 *           example: hPa
 *         cobertura_nubes:
 *           type: string
 *           example: "%"
 *
 *     RespuestaClima:
 *       type: object
 *       description: Respuesta completa del endpoint /api/weather.
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           type: object
 *           properties:
 *             ciudad:
 *               $ref: '#/components/schemas/Ciudad'
 *             clima_actual:
 *               $ref: '#/components/schemas/ClimaActual'
 *             unidades:
 *               $ref: '#/components/schemas/UnidadesClima'
 *
 *     ResultadoGeocodificacion:
 *       type: object
 *       description: Un resultado individual de la búsqueda de geocodificación.
 *       properties:
 *         nombre:
 *           type: string
 *           example: Berlín
 *         pais:
 *           type: string
 *           example: Alemania
 *         codigo_pais:
 *           type: string
 *           example: DE
 *         latitud:
 *           type: number
 *           format: float
 *           example: 52.52437
 *         longitud:
 *           type: number
 *           format: float
 *           example: 13.41053
 *         elevacion_m:
 *           type: number
 *           format: float
 *           example: 74
 *         zona_horaria:
 *           type: string
 *           example: Europe/Berlin
 *         poblacion:
 *           type: integer
 *           nullable: true
 *           example: 3426354
 *         region:
 *           type: string
 *           nullable: true
 *           example: Berlín
 *
 *     RespuestaGeocodificacion:
 *       type: object
 *       description: Respuesta completa del endpoint /api/weather/geocode.
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           type: object
 *           properties:
 *             ciudad_buscada:
 *               type: string
 *               example: Berlin
 *             total_resultados:
 *               type: integer
 *               example: 5
 *             resultados:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/ResultadoGeocodificacion'
 *
 *     Error400:
 *       type: object
 *       description: Error de validación en los parámetros.
 *       properties:
 *         success:
 *           type: boolean
 *           example: false
 *         error:
 *           type: object
 *           properties:
 *             status:
 *               type: integer
 *               example: 400
 *             message:
 *               type: string
 *               example: Error de validación en los parámetros de la solicitud.
 *             detalles:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   campo:
 *                     type: string
 *                     example: city
 *                   mensaje:
 *                     type: string
 *                     example: El parámetro "city" es requerido y no puede estar vacío.
 *
 *     Error404:
 *       type: object
 *       description: Ciudad no encontrada.
 *       properties:
 *         success:
 *           type: boolean
 *           example: false
 *         error:
 *           type: object
 *           properties:
 *             status:
 *               type: integer
 *               example: 404
 *             message:
 *               type: string
 *               example: No se encontró ninguna ciudad con el nombre "XYZ". Verifica la ortografía e intenta de nuevo.
 *
 *     Error429:
 *       type: object
 *       description: Límite de solicitudes excedido.
 *       properties:
 *         success:
 *           type: boolean
 *           example: false
 *         error:
 *           type: object
 *           properties:
 *             status:
 *               type: integer
 *               example: 429
 *             message:
 *               type: string
 *               example: Has superado el límite de solicitudes. Por favor, intenta de nuevo en 15 minutos.
 *
 *     Error5xx:
 *       type: object
 *       description: Error del servidor o de conectividad con APIs externas.
 *       properties:
 *         success:
 *           type: boolean
 *           example: false
 *         error:
 *           type: object
 *           properties:
 *             status:
 *               type: integer
 *               example: 502
 *             message:
 *               type: string
 *               example: La API meteorológica devolvió un error.
 */

// ── Endpoint: Clima actual ────────────────────────────────────────────────────

/**
 * @swagger
 * /api/weather:
 *   get:
 *     summary: Obtener el clima actual de una ciudad
 *     tags: [Clima]
 *     description: |
 *       Endpoint principal de la API.
 *
 *       Dado el nombre de una ciudad realiza estos pasos en secuencia:
 *       1. **Geocodificación** — busca la ciudad en la Geocoding API de Open-Meteo y obtiene su latitud y longitud.
 *       2. **Clima actual** — consulta la Weather Forecast API con las coordenadas y recupera todas las variables meteorológicas del momento.
 *       3. **Enriquecimiento** — traduce el código WMO numérico a una descripción textual en español.
 *
 *       La respuesta incluye datos geográficos de la ciudad, variables meteorológicas completas y sus unidades de medida.
 *     parameters:
 *       - in: query
 *         name: city
 *         required: true
 *         schema:
 *           type: string
 *           minLength: 2
 *           maxLength: 100
 *         description: Nombre de la ciudad a consultar. Mínimo 2 caracteres.
 *         example: Madrid
 *     responses:
 *       200:
 *         description: Datos meteorológicos obtenidos exitosamente.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/RespuestaClima'
 *       400:
 *         description: El parámetro `city` está ausente, vacío o tiene formato inválido.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error400'
 *       404:
 *         description: No se encontró ninguna ciudad con ese nombre.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error404'
 *       429:
 *         description: Se superó el límite de 100 solicitudes por IP cada 15 minutos.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error429'
 *       502:
 *         description: La API externa de Open-Meteo respondió con un error.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error5xx'
 *       503:
 *         description: No fue posible conectarse con la API externa.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error5xx'
 *       504:
 *         description: Tiempo de espera agotado al consultar la API externa.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error5xx'
 */
router.get("/weather", validateCity, getWeather);

// ── Endpoint: Solo geocodificación ────────────────────────────────────────────

/**
 * @swagger
 * /api/weather/geocode:
 *   get:
 *     summary: Geocodificar una ciudad (obtener coordenadas)
 *     tags: [Clima]
 *     description: |
 *       Consulta únicamente la **Geocoding API de Open-Meteo** y devuelve hasta **5 coincidencias**
 *       para el nombre proporcionado, ordenadas por relevancia.
 *
 *       Útil cuando una ciudad tiene homónimos en varios países (ej. "Springfield", "Berlin") y
 *       se desea verificar cuál se seleccionaría en la consulta de clima, o simplemente obtener
 *       latitud y longitud de una ubicación.
 *     parameters:
 *       - in: query
 *         name: city
 *         required: true
 *         schema:
 *           type: string
 *           minLength: 2
 *           maxLength: 100
 *         description: Nombre de la ciudad a geocodificar. Mínimo 2 caracteres.
 *         example: Berlin
 *     responses:
 *       200:
 *         description: Resultados de geocodificación obtenidos exitosamente.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/RespuestaGeocodificacion'
 *       400:
 *         description: El parámetro `city` está ausente, vacío o tiene formato inválido.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error400'
 *       404:
 *         description: No se encontró ninguna ciudad con ese nombre.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error404'
 *       429:
 *         description: Se superó el límite de solicitudes por IP.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error429'
 *       502:
 *         description: La API de geocodificación respondió con un error.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error5xx'
 *       503:
 *         description: No fue posible conectarse con la API de geocodificación.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error5xx'
 *       504:
 *         description: Tiempo de espera agotado al consultar la API de geocodificación.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error5xx'
 */
router.get("/weather/geocode", validateCity, geocodeCity);

// ── Endpoint: Pronóstico diario ───────────────────────────────────────────────

/**
 * @swagger
 * components:
 *   schemas:
 *
 *     DiasPronostico:
 *       type: object
 *       description: Datos meteorológicos de un día del pronóstico.
 *       properties:
 *         fecha:
 *           type: string
 *           format: date
 *           description: Fecha del día pronosticado (YYYY-MM-DD).
 *           example: "2026-04-04"
 *         descripcion_tiempo:
 *           type: string
 *           description: Descripción en español del estado del tiempo más severo del día.
 *           example: Parcialmente nublado
 *         codigo_wmo:
 *           type: integer
 *           description: Código WMO del estado del tiempo del día.
 *           example: 2
 *         temperatura_max_c:
 *           type: number
 *           format: float
 *           description: Temperatura máxima del día (°C).
 *           example: 22.4
 *         temperatura_min_c:
 *           type: number
 *           format: float
 *           description: Temperatura mínima del día (°C).
 *           example: 11.8
 *         sensacion_termica_max_c:
 *           type: number
 *           format: float
 *           description: Sensación térmica máxima del día (°C).
 *           example: 20.1
 *         sensacion_termica_min_c:
 *           type: number
 *           format: float
 *           description: Sensación térmica mínima del día (°C).
 *           example: 9.3
 *         precipitacion_total_mm:
 *           type: number
 *           format: float
 *           description: Precipitación total acumulada en el día (mm).
 *           example: 0
 *         lluvia_total_mm:
 *           type: number
 *           format: float
 *           description: Lluvia total acumulada en el día (mm).
 *           example: 0
 *         nieve_total_cm:
 *           type: number
 *           format: float
 *           description: Nieve total acumulada en el día (cm).
 *           example: 0
 *         probabilidad_precipitacion_pct:
 *           type: integer
 *           description: Probabilidad máxima de precipitación del día (%).
 *           example: 10
 *         viento_max_kmh:
 *           type: number
 *           format: float
 *           description: Velocidad máxima del viento del día (km/h).
 *           example: 18.7
 *         rafagas_max_kmh:
 *           type: number
 *           format: float
 *           description: Ráfagas máximas del día (km/h).
 *           example: 32.4
 *         viento_direccion_dominante:
 *           type: integer
 *           description: Dirección dominante del viento en el día (°).
 *           example: 315
 *         amanecer:
 *           type: string
 *           format: date-time
 *           description: Hora del amanecer (hora local).
 *           example: "2026-04-04T07:12"
 *         anochecer:
 *           type: string
 *           format: date-time
 *           description: Hora del anochecer (hora local).
 *           example: "2026-04-04T20:35"
 *         uv_index_max:
 *           type: number
 *           format: float
 *           description: Índice UV máximo del día (0-11+).
 *           example: 5.2
 *
 *     RespuestaPronostico:
 *       type: object
 *       description: Respuesta completa del endpoint /api/weather/forecast.
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           type: object
 *           properties:
 *             ciudad:
 *               $ref: '#/components/schemas/Ciudad'
 *             pronostico_meta:
 *               type: object
 *               description: Resumen del rango del pronóstico solicitado.
 *               properties:
 *                 dias_solicitados:
 *                   type: integer
 *                   example: 7
 *                 dias_retornados:
 *                   type: integer
 *                   example: 7
 *                 desde:
 *                   type: string
 *                   format: date
 *                   example: "2026-04-03"
 *                 hasta:
 *                   type: string
 *                   format: date
 *                   example: "2026-04-09"
 *             pronostico:
 *               type: array
 *               description: Array de pronósticos, un objeto por día.
 *               items:
 *                 $ref: '#/components/schemas/DiasPronostico'
 *             unidades:
 *               type: object
 *               description: Unidades de medida de cada variable del pronóstico.
 *               properties:
 *                 temperatura:
 *                   type: string
 *                   example: "°C"
 *                 precipitacion:
 *                   type: string
 *                   example: mm
 *                 viento:
 *                   type: string
 *                   example: km/h
 *                 uv_index:
 *                   type: string
 *                   example: ""
 */

/**
 * @swagger
 * /api/weather/forecast:
 *   get:
 *     summary: Pronóstico meteorológico diario de una ciudad
 *     tags: [Clima]
 *     description: |
 *       Devuelve el pronóstico meteorológico día a día para una ciudad, con un
 *       horizonte configurable de **1 a 16 días** (defecto: 7 días).
 *
 *       Flujo interno:
 *       1. **Geocodificación** — obtiene latitud, longitud y zona horaria de la ciudad.
 *       2. **Pronóstico diario** — consulta Open-Meteo con el parámetro `daily` para obtener
 *          temperatura, precipitación, viento, UV, amanecer/anochecer y más, por día.
 *       3. **Transformación** — convierte los arrays paralelos de la API en un array de
 *          objetos, uno por día, con la descripción WMO en español incluida.
 *
 *       Las variables diarias son agregaciones del modelo meteorológico (máximos, mínimos
 *       y sumas), no valores instantáneos.
 *     parameters:
 *       - in: query
 *         name: city
 *         required: true
 *         schema:
 *           type: string
 *           minLength: 2
 *           maxLength: 100
 *         description: Nombre de la ciudad a consultar. Mínimo 2 caracteres.
 *         example: Tokyo
 *       - in: query
 *         name: days
 *         required: false
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 16
 *           default: 7
 *         description: Número de días a pronosticar (1-16). Por defecto 7.
 *         example: 5
 *     responses:
 *       200:
 *         description: Pronóstico diario obtenido exitosamente.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/RespuestaPronostico'
 *       400:
 *         description: El parámetro `city` está ausente/inválido, o `days` está fuera del rango 1-16.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error400'
 *       404:
 *         description: No se encontró ninguna ciudad con ese nombre.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error404'
 *       429:
 *         description: Se superó el límite de solicitudes por IP.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error429'
 *       502:
 *         description: La API externa de Open-Meteo respondió con un error.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error5xx'
 *       503:
 *         description: No fue posible conectarse con la API externa.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error5xx'
 *       504:
 *         description: Tiempo de espera agotado al consultar la API externa.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error5xx'
 */
router.get("/weather/forecast", validateForecast, getForecast);

module.exports = router;
