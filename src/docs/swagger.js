"use strict";

/**
 * Configuración de Swagger / OpenAPI 3.0.
 *
 * Usa `swagger-jsdoc` para generar automáticamente la especificación OpenAPI
 * a partir de los comentarios JSDoc `@swagger` dispersos en los archivos de rutas.
 *
 * La spec resultante se pasa a `swagger-ui-express` en app.js para servir la
 * interfaz interactiva en GET /api-docs.
 *
 * @module docs/swagger
 */

const swaggerJsdoc = require("swagger-jsdoc");
const path = require("path");

/** @type {import('swagger-jsdoc').Options} */
const options = {
  definition: {
    openapi: "3.0.0",

    info: {
      title: "API Consulta Clima",
      version: "1.0.0",
      description: `
## Descripción

API RESTful para consulta de datos meteorológicos en tiempo real.
Permite obtener el clima actual de cualquier ciudad del mundo sin necesidad de clave de API.

## Flujo de datos

1. El cliente proporciona el **nombre de una ciudad** como parámetro de consulta.
2. La API consulta la **[Geocoding API de Open-Meteo](https://geocoding-api.open-meteo.com/)** para obtener latitud y longitud.
3. Con las coordenadas, consulta la **[Weather Forecast API](https://api.open-meteo.com/)** para obtener los datos actuales.
4. Se enriquece la respuesta con la **descripción textual** del estado del tiempo (códigos WMO).

## Fuente de datos

- **Open-Meteo** — APIs meteorológicas gratuitas para uso no comercial.
- Datos basados en modelos numéricos de alta resolución (ICON, GFS, ECMWF, entre otros).

## Límites de uso
- 100 solicitudes por IP cada 15 minutos.
      `,
      contact: {
        name: "Open-Meteo Docs",
        url: "https://open-meteo.com/en/docs",
      },
      license: {
        name: "MIT",
        url: "https://opensource.org/licenses/MIT",
      },
    },

    servers: [
      {
        url: "http://localhost:3000",
        description: "Servidor de desarrollo local",
      },
    ],

    tags: [
      {
        name: "Clima",
        description:
          "Endpoints para consulta de datos meteorológicos y geocodificación",
      },
      {
        name: "Sistema",
        description: "Endpoints de monitoreo y estado del servidor",
      },
    ],

    // Los schemas de componentes se declaran en weather.routes.js
    // para mantener la especificación junto al código que los usa.
    components: {},
  },

  /**
   * Rutas de archivos donde swagger-jsdoc buscará anotaciones @swagger.
   * El glob `routes/*.js` captura todos los archivos de rutas actuales y futuros.
   * `app.js` se incluye para el endpoint /health.
   */
  apis: [
    path.join(__dirname, "../routes/*.js"),
    path.join(__dirname, "../app.js"),
  ],
};

/** Especificación OpenAPI 3.0 generada a partir de los comentarios JSDoc. */
const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
