"use strict";

/**
 * Instancia principal de la aplicación Express.
 *
 * Configura y registra, en orden, todos los middleware globales y las rutas
 * de la API. Esta separación entre `app.js` (configuración Express) y
 * `server.js` (arranque HTTP) sigue las mejores prácticas de Node.js y
 * facilita los tests de integración.
 *
 * Orden de registro de middleware (el orden importa en Express):
 *   1. Seguridad         → helmet (headers HTTP seguros)
 *   2. CORS              → cors (control de acceso entre dominios)
 *   3. Parsing           → express.json / express.urlencoded
 *   4. Logging           → morgan (log de peticiones HTTP en consola)
 *   5. Swagger UI        → sirve la documentación interactiva en /api-docs
 *   6. Health check      → GET /health
 *   7. Rutas de la API   → /api (con rate limiting aplicado solo aquí)
 *   8. 404 genérico      → rutas no encontradas
 *   9. Error handler     → manejador global de errores (debe ser el último)
 *
 * @module app
 */

const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const morgan = require("morgan");
const swaggerUi = require("swagger-ui-express");

const swaggerSpec = require("./docs/swagger");
const weatherRoutes = require("./routes/weather.routes");
const errorHandler = require("./middleware/errorHandler");
const rateLimiter = require("./middleware/rateLimiter");

const app = express();

// ── 1. Seguridad: Helmet ──────────────────────────────────────────────────────
// Establece múltiples headers HTTP de seguridad automáticamente:
// X-Content-Type-Options, X-Frame-Options, HSTS, DNSPrefetchControl, etc.
// La CSP se relaja levemente para permitir los scripts y estilos inline que
// requiere Swagger UI para renderizar correctamente.
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"], // Requerido por Swagger UI
        styleSrc: ["'self'", "'unsafe-inline'"], // Requerido por Swagger UI
        imgSrc: ["'self'", "data:"],
        fontSrc: ["'self'"],
        connectSrc: ["'self'"],
      },
    },
  }),
);

// ── 2. CORS ───────────────────────────────────────────────────────────────────
// Permite solicitudes desde cualquier origen (configuración adecuada para una
// API pública de consulta). En producción se podría restringir con `origin: [...]`.
app.use(cors());

// ── 3. Parsing de cuerpo de solicitudes ──────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// ── 4. Logging HTTP ───────────────────────────────────────────────────────────
// Formato 'dev': colorea la salida y muestra método, URL, código y tiempo.
// Usa 'combined' en producción para logs compatibles con herramientas de análisis.
app.use(morgan("dev"));

// ── 5. Documentación Swagger / OpenAPI ───────────────────────────────────────
// Sirve la interfaz interactiva Swagger UI en GET /api-docs.
// La especificación OpenAPI se genera automáticamente desde los comentarios
// @swagger en los archivos de rutas (ver src/docs/swagger.js).
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    customSiteTitle: "API Consulta Clima — Docs",
    // Oculta la barra superior de Swagger UI para una apariencia más limpia
    customCss: ".swagger-ui .topbar { display: none }",
    swaggerOptions: {
      // Colapsa los endpoints por defecto para una primera vista más ordenada
      docExpansion: "list",
    },
  }),
);

// ── 6. Health Check ───────────────────────────────────────────────────────────
// Endpoint liviano para verificar que el servidor está en línea.
// Útil para load balancers, Docker healthchecks y monitoreo general.

/**
 * @swagger
 * /health:
 *   get:
 *     summary: Estado del servidor
 *     tags: [Sistema]
 *     description: Verifica que el servidor está en línea y funcionando. No consume las APIs externas.
 *     responses:
 *       200:
 *         description: Servidor en línea y operativo.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Servidor en línea
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                   example: "2026-04-03T14:00:00.000Z"
 *                 version:
 *                   type: string
 *                   example: "1.0.0"
 */
app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Servidor en línea",
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || "1.0.0",
  });
});

// ── 7. Rutas de la API ────────────────────────────────────────────────────────
// El rate limiter se aplica SOLO a las rutas /api/* para no afectar
// a /health ni a /api-docs.
app.use("/api", rateLimiter, weatherRoutes);

// ── 8. Ruta no encontrada (404) ───────────────────────────────────────────────
// Captura cualquier ruta que no haya coincidido con las anteriores.
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      status: 404,
      message: `La ruta '${req.originalUrl}' no existe en esta API. Consulta la documentación en /api-docs.`,
    },
  });
});

// ── 9. Manejador Global de Errores ────────────────────────────────────────────
// DEBE ser el último middleware registrado. Express lo reconoce como handler
// de errores por su firma de 4 parámetros: (err, req, res, next).
app.use(errorHandler);

module.exports = app;
