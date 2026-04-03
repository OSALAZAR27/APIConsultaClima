# 🌤️ API Consulta Clima

API RESTful profesional construida con **Node.js + Express** que permite consultar el clima actual de cualquier ciudad del mundo. Utiliza la [Geocoding API](https://geocoding-api.open-meteo.com/) y la [Weather Forecast API](https://api.open-meteo.com/) de **Open-Meteo** — completamente gratuitas, sin clave de API requerida.

Documentada con **Swagger UI** (OpenAPI 3.0) e implementada siguiendo las mejores prácticas de seguridad (OWASP), validación de entradas y manejo estructurado de errores.

---

## Tabla de contenidos

1. [Características](#características)
2. [Tecnologías y dependencias](#tecnologías-y-dependencias)
3. [Arquitectura del proyecto](#arquitectura-del-proyecto)
4. [Requisitos previos](#requisitos-previos)
5. [Instalación y configuración](#instalación-y-configuración)
6. [Ejecución](#ejecución)
7. [Endpoints](#endpoints)
8. [Referencia de respuestas](#referencia-de-respuestas)
9. [Códigos de error](#códigos-de-error)
10. [Variables de entorno](#variables-de-entorno)
11. [Seguridad implementada](#seguridad-implementada)
12. [Flujo interno de datos](#flujo-interno-de-datos)
13. [Pruebas con Postman](#pruebas-con-postman)

---

## Características

- **Consulta de clima en tiempo real** para cualquier ciudad del mundo.
- **Geocodificación integrada**: convierte nombres de ciudades a latitud/longitud automáticamente.
- **15 variables meteorológicas**: temperatura, sensación térmica, humedad, viento, precipitación, presión, cobertura de nubes, y más.
- **Descripción textual en español** del estado del tiempo (a partir del código estándar WMO).
- **Documentación interactiva** con Swagger UI — prueba los endpoints directamente desde el navegador.
- **Sin clave de API** — Open-Meteo es gratuita para uso no comercial (hasta 10.000 llamadas/día).
- **Manejo robusto de errores** con respuestas JSON estructuradas y códigos HTTP correctos.
- **Seguridad** con Helmet, rate limiting y sanitización de entradas (anti-XSS).
- **Graceful Shutdown** — cierra conexiones limpiamente ante señales SIGTERM/SIGINT.

---

## Tecnologías y dependencias

### Producción

| Paquete              | Versión | Propósito                                          |
| -------------------- | ------- | -------------------------------------------------- |
| `express`            | ^4.21   | Framework web HTTP                                 |
| `axios`              | ^1.8    | Cliente HTTP para llamadas a Open-Meteo            |
| `express-validator`  | ^7.2    | Validación y sanitización de parámetros de entrada |
| `swagger-jsdoc`      | ^6.2    | Genera la spec OpenAPI 3.0 desde comentarios JSDoc |
| `swagger-ui-express` | ^5.0    | Sirve la interfaz Swagger UI                       |
| `dotenv`             | ^16.4   | Carga de variables de entorno desde `.env`         |
| `helmet`             | ^7.1    | Headers HTTP de seguridad                          |
| `cors`               | ^2.8    | Control de acceso entre dominios (CORS)            |
| `morgan`             | ^1.10   | Logger de peticiones HTTP                          |
| `express-rate-limit` | ^7.5    | Limitación de tasa de solicitudes por IP           |

### Desarrollo

| Paquete   | Versión | Propósito                                            |
| --------- | ------- | ---------------------------------------------------- |
| `nodemon` | ^3.1    | Reinicio automático del servidor al detectar cambios |

---

## Arquitectura del proyecto

```
APIConsultaClima/
│
├── server.js                      # Punto de entrada: abre el puerto HTTP, graceful shutdown
│
├── src/
│   ├── app.js                     # Configura Express: middleware, rutas, Swagger, error handler
│   │
│   ├── config/
│   │   └── config.js              # Configuración centralizada (PORT, URLs, timeouts, rate limit)
│   │
│   ├── controllers/
│   │   └── weather.controller.js  # Orquesta los servicios y construye la respuesta final
│   │
│   ├── docs/
│   │   └── swagger.js             # Configuración swagger-jsdoc (metadatos de la API)
│   │
│   ├── middleware/
│   │   ├── errorHandler.js        # Manejador global de errores (último middleware en app.js)
│   │   ├── rateLimiter.js         # Rate limiting: 100 req/IP cada 15 minutos
│   │   └── validate.js            # Validación del parámetro `city` con express-validator
│   │
│   ├── routes/
│   │   └── weather.routes.js      # Definición de rutas + schemas y anotaciones @swagger
│   │
│   ├── services/
│   │   ├── geocoding.service.js   # Llama a la Geocoding API de Open-Meteo
│   │   └── weather.service.js     # Llama a la Weather Forecast API de Open-Meteo
│   │
│   └── utils/
│       ├── ApiError.js            # Clase personalizada de error con statusCode
│       └── wmoInterpretation.js   # Tabla de códigos WMO → descripción en español
│
├── .env                           # Variables de entorno (NO subir al repositorio)
├── .env.example                   # Plantilla de variables de entorno
├── .gitignore
└── package.json
```

### Patrón de capas

La aplicación sigue una **arquitectura en capas** clásica con separación estricta de responsabilidades:

```
HTTP Request
     │
     ▼
[ Middleware global ]  ← Helmet · CORS · Morgan · Rate Limiter
     │
     ▼
[ Validación ]         ← express-validator (validate.js)
     │
     ▼
[ Controlador ]        ← weather.controller.js  (orquestador)
     │         │
     ▼         ▼
[ Servicio ]  [ Servicio ]  ← geocoding.service.js · weather.service.js
     │
     ▼
[ APIs externas ]      ← Open-Meteo Geocoding + Weather APIs
     │
     ▼
[ Utilidades ]         ← wmoInterpretation.js (enriquecimiento de datos)
     │
     ▼
HTTP Response (JSON estructurado)
```

Si ocurre un error en cualquier capa, se propaga con `next(error)` hasta el **errorHandler** global.

---

## Requisitos previos

- **Node.js** v16 o superior (recomendado v18+)
- **npm** v8 o superior
- Conexión a internet (para consultar las APIs de Open-Meteo)

Verifica tu versión de Node.js:

```bash
node --version
```

---

## Instalación y configuración

### 1. Clonar o descargar el proyecto

```bash
git clone <url-del-repositorio>
cd APIConsultaClima
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Configurar las variables de entorno

Copia el archivo de ejemplo y ajusta los valores si es necesario:

```bash
# Linux / macOS
cp .env.example .env

# Windows (PowerShell)
Copy-Item .env.example .env
```

El archivo `.env` por defecto ya funciona sin modificaciones:

```env
PORT=3000
GEOCODING_API_URL=https://geocoding-api.open-meteo.com/v1/search
WEATHER_API_URL=https://api.open-meteo.com/v1/forecast
```

> **Nota:** El archivo `.env` está en `.gitignore` y nunca debe subirse al repositorio. Usa `.env.example` como referencia para otros desarrolladores.

---

## Ejecución

### Modo desarrollo (con recarga automática)

```bash
npm run dev
```

Nodemon observa los cambios en los archivos y reinicia el servidor automáticamente.

### Modo producción

```bash
npm start
```

Al iniciar verás en consola:

```
══════════════════════════════════════════════════
  API Consulta Clima — Servidor iniciado
══════════════════════════════════════════════════
  Servidor:    http://localhost:3000
  Docs:        http://localhost:3000/api-docs
  Health:      http://localhost:3000/health
  Clima:       http://localhost:3000/api/weather?city=Madrid
══════════════════════════════════════════════════
```

---

## Endpoints

### Resumen

| Método | Ruta                   | Descripción                                      |
| ------ | ---------------------- | ------------------------------------------------ |
| `GET`  | `/health`              | Verifica que el servidor está en línea           |
| `GET`  | `/api/weather`         | Clima actual completo de una ciudad              |
| `GET`  | `/api/weather/geocode` | Geolocalización de una ciudad (solo coordenadas) |
| `GET`  | `/api-docs`            | Documentación Swagger UI interactiva             |

---

### `GET /health`

Endpoint liviano para monitoreo. No consume APIs externas.

**Request:**

```
GET http://localhost:3000/health
```

**Response `200 OK`:**

```json
{
  "success": true,
  "message": "Servidor en línea",
  "timestamp": "2026-04-03T20:09:56.280Z",
  "version": "1.0.0"
}
```

---

### `GET /api/weather`

**Endpoint principal.** Dado el nombre de una ciudad, realiza estas operaciones en secuencia:

1. Geocodifica la ciudad → obtiene latitud y longitud.
2. Consulta el clima actual con las coordenadas.
3. Enriquece el código WMO con su descripción textual en español.

**Parámetros de query:**

| Parámetro | Tipo     | Requerido | Descripción                                           |
| --------- | -------- | --------- | ----------------------------------------------------- |
| `city`    | `string` | Sí        | Nombre de la ciudad. Mínimo 2, máximo 100 caracteres. |

**Request:**

```
GET http://localhost:3000/api/weather?city=Madrid
```

**Response `200 OK`:**

```json
{
  "success": true,
  "data": {
    "ciudad": {
      "nombre": "Madrid",
      "pais": "España",
      "codigo_pais": "ES",
      "latitud": 40.4165,
      "longitud": -3.70256,
      "elevacion_m": 665,
      "zona_horaria": "Europe/Madrid",
      "abreviacion_zona_horaria": "GMT+2"
    },
    "clima_actual": {
      "hora": "2026-04-03T22:00",
      "temperatura_c": 16.1,
      "sensacion_termica_c": 12.6,
      "humedad_relativa_pct": 31,
      "es_de_dia": false,
      "precipitacion_mm": 0,
      "lluvia_mm": 0,
      "chubascos_mm": 0,
      "nieve_cm": 0,
      "cobertura_nubes_pct": 0,
      "presion_nivel_mar_hpa": 1022.8,
      "presion_superficial_hpa": 947.6,
      "viento_velocidad_kmh": 8.6,
      "viento_direccion_grados": 345,
      "viento_rafagas_kmh": 22.7,
      "codigo_wmo": 0,
      "descripcion_tiempo": "Cielo despejado"
    },
    "unidades": {
      "temperatura": "°C",
      "sensacion_termica": "°C",
      "humedad": "%",
      "precipitacion": "mm",
      "lluvia": "mm",
      "nieve": "cm",
      "viento": "km/h",
      "rafagas": "km/h",
      "presion": "hPa",
      "cobertura_nubes": "%"
    }
  }
}
```

---

### `GET /api/weather/geocode`

Consulta únicamente la Geocoding API y devuelve hasta **5 coincidencias** ordenadas por relevancia. Útil para verificar cuál ciudad se seleccionaría cuando hay homónimos en diferentes países (ej. "Berlin", "Springfield").

**Parámetros de query:**

| Parámetro | Tipo     | Requerido | Descripción                                           |
| --------- | -------- | --------- | ----------------------------------------------------- |
| `city`    | `string` | Sí        | Nombre de la ciudad. Mínimo 2, máximo 100 caracteres. |

**Request:**

```
GET http://localhost:3000/api/weather/geocode?city=Berlin
```

**Response `200 OK`:**

```json
{
  "success": true,
  "data": {
    "ciudad_buscada": "Berlin",
    "total_resultados": 5,
    "resultados": [
      {
        "nombre": "Berlín",
        "pais": "Alemania",
        "codigo_pais": "DE",
        "latitud": 52.52437,
        "longitud": 13.41053,
        "elevacion_m": 74,
        "zona_horaria": "Europe/Berlin",
        "poblacion": 3426354,
        "region": "Berlín"
      },
      {
        "nombre": "Berlin",
        "pais": "Estados Unidos",
        "codigo_pais": "US",
        "latitud": 44.46867,
        "longitud": -71.18508,
        "elevacion_m": 311,
        "zona_horaria": "America/New_York",
        "poblacion": 9367,
        "region": "New Hampshire"
      }
    ]
  }
}
```

---

### `GET /api/weather/forecast`

Devuelve el pronóstico meteorológico **día a día** con un horizonte configurable de **1 a 16 días** (por defecto 7). Cada día del pronóstico incluye temperaturas máxima y mínima, precipitación acumulada, probabilidad de lluvia, viento, índice UV, hora de amanecer/anochecer y descripción WMO en español.

**Parámetros de query:**

| Parámetro | Tipo      | Requerido | Default | Descripción                                           |
| --------- | --------- | --------- | ------- | ----------------------------------------------------- |
| `city`    | `string`  | Sí        | —       | Nombre de la ciudad. Mínimo 2, máximo 100 caracteres. |
| `days`    | `integer` | No        | `7`     | Número de días a pronosticar. Rango: 1-16.            |

**Request:**

```
GET http://localhost:3000/api/weather/forecast?city=Tokyo&days=3
```

**Response `200 OK`:**

```json
{
  "success": true,
  "data": {
    "ciudad": {
      "nombre": "Tokyo",
      "pais": "Japón",
      "codigo_pais": "JP",
      "latitud": 35.6895,
      "longitud": 139.69171,
      "elevacion_m": 40,
      "zona_horaria": "Asia/Tokyo",
      "abreviacion_zona_horaria": "JST"
    },
    "pronostico_meta": {
      "dias_solicitados": 3,
      "dias_retornados": 3,
      "desde": "2026-04-03",
      "hasta": "2026-04-05"
    },
    "pronostico": [
      {
        "fecha": "2026-04-03",
        "descripcion_tiempo": "Parcialmente nublado",
        "codigo_wmo": 2,
        "temperatura_max_c": 19.8,
        "temperatura_min_c": 12.1,
        "sensacion_termica_max_c": 18.2,
        "sensacion_termica_min_c": 10.5,
        "precipitacion_total_mm": 0,
        "lluvia_total_mm": 0,
        "nieve_total_cm": 0,
        "probabilidad_precipitacion_pct": 5,
        "viento_max_kmh": 14.2,
        "rafagas_max_kmh": 26.6,
        "viento_direccion_dominante": 270,
        "amanecer": "2026-04-03T05:31",
        "anochecer": "2026-04-03T18:12",
        "uv_index_max": 6.1
      }
    ],
    "unidades": {
      "temperatura": "°C",
      "precipitacion": "mm",
      "lluvia": "mm",
      "nieve": "cm",
      "probabilidad_precip": "%",
      "viento": "km/h",
      "rafagas": "km/h",
      "uv_index": ""
    }
  }
}
```

---

### `GET /api-docs`

Interfaz **Swagger UI** interactiva. Permite explorar y probar todos los endpoints directamente desde el navegador sin herramientas adicionales.

```
http://localhost:3000/api-docs
```

---

## Referencia de respuestas

### Variables meteorológicas (`clima_actual`)

| Campo                     | Unidad   | Descripción                                                     |
| ------------------------- | -------- | --------------------------------------------------------------- |
| `hora`                    | ISO 8601 | Hora local del reporte meteorológico                            |
| `temperatura_c`           | °C       | Temperatura del aire a 2 m de altura                            |
| `sensacion_termica_c`     | °C       | Temperatura aparente (considera viento y humedad)               |
| `humedad_relativa_pct`    | %        | Humedad relativa del aire                                       |
| `es_de_dia`               | boolean  | `true` si hay luz solar en este momento                         |
| `precipitacion_mm`        | mm       | Total de precipitación de la última hora                        |
| `lluvia_mm`               | mm       | Lluvia de la última hora                                        |
| `chubascos_mm`            | mm       | Chubascos convectivos de la última hora                         |
| `nieve_cm`                | cm       | Nieve caída en la última hora                                   |
| `cobertura_nubes_pct`     | %        | Porcentaje del cielo cubierto por nubes                         |
| `presion_nivel_mar_hpa`   | hPa      | Presión atmosférica al nivel del mar                            |
| `presion_superficial_hpa` | hPa      | Presión atmosférica en la superficie local                      |
| `viento_velocidad_kmh`    | km/h     | Velocidad del viento a 10 m de altura                           |
| `viento_direccion_grados` | °        | Dirección del viento (0°=Norte, 90°=Este, 180°=Sur, 270°=Oeste) |
| `viento_rafagas_kmh`      | km/h     | Ráfaga máxima de viento registrada                              |
| `codigo_wmo`              | entero   | Código numérico WMO del estado del tiempo                       |
| `descripcion_tiempo`      | texto    | Descripción en español del estado del tiempo                    |

### Variables del pronóstico diario (`pronostico[]`)

| Campo                            | Unidad     | Descripción                                                     |
| -------------------------------- | ---------- | --------------------------------------------------------------- |
| `fecha`                          | YYYY-MM-DD | Fecha del día pronosticado                                      |
| `descripcion_tiempo`             | texto      | Descripción en español del estado del tiempo más severo del día |
| `codigo_wmo`                     | entero     | Código WMO del día                                              |
| `temperatura_max_c`              | °C         | Temperatura máxima del día                                      |
| `temperatura_min_c`              | °C         | Temperatura mínima del día                                      |
| `sensacion_termica_max_c`        | °C         | Sensación térmica máxima                                        |
| `sensacion_termica_min_c`        | °C         | Sensación térmica mínima                                        |
| `precipitacion_total_mm`         | mm         | Precipitación total acumulada                                   |
| `lluvia_total_mm`                | mm         | Lluvia total acumulada                                          |
| `nieve_total_cm`                 | cm         | Nieve total acumulada                                           |
| `probabilidad_precipitacion_pct` | %          | Probabilidad máxima de precipitación                            |
| `viento_max_kmh`                 | km/h       | Velocidad máxima del viento                                     |
| `rafagas_max_kmh`                | km/h       | Ráfagas máximas                                                 |
| `viento_direccion_dominante`     | °          | Dirección dominante del viento                                  |
| `amanecer`                       | ISO 8601   | Hora del amanecer (hora local)                                  |
| `anochecer`                      | ISO 8601   | Hora del anochecer (hora local)                                 |
| `uv_index_max`                   | índice     | Índice UV máximo del día (0-11+)                                |

### Códigos WMO soportados

| Código       | Descripción                              |
| ------------ | ---------------------------------------- |
| 0            | Cielo despejado                          |
| 1            | Principalmente despejado                 |
| 2            | Parcialmente nublado                     |
| 3            | Nublado                                  |
| 45 / 48      | Niebla / Niebla con escarcha             |
| 51 / 53 / 55 | Llovizna ligera / moderada / intensa     |
| 61 / 63 / 65 | Lluvia ligera / moderada / fuerte        |
| 71 / 73 / 75 | Nevada ligera / moderada / intensa       |
| 80 / 81 / 82 | Chubascos ligeros / moderados / intensos |
| 95           | Tormenta eléctrica                       |
| 96 / 99      | Tormenta eléctrica con granizo           |

---

## Códigos de error

Todos los errores devuelven JSON con el mismo formato consistente:

```json
{
  "success": false,
  "error": {
    "status": <código HTTP>,
    "message": "<descripción del error>"
  }
}
```

Los errores de validación (`400`) incluyen además el campo `detalles`:

```json
{
  "success": false,
  "error": {
    "status": 400,
    "message": "Error de validación en los parámetros de la solicitud.",
    "detalles": [
      {
        "campo": "city",
        "mensaje": "El parámetro \"city\" es requerido y no puede estar vacío."
      }
    ]
  }
}
```

### Tabla de códigos

| Código | Causa                                                       | Ejemplo                          |
| ------ | ----------------------------------------------------------- | -------------------------------- |
| `400`  | Parámetro `city` ausente, vacío, o con formato inválido     | `GET /api/weather`               |
| `404`  | Ciudad no encontrada en la base de datos de Open-Meteo      | `?city=XYZ_Ficticia`             |
| `404`  | Ruta de la API no existe                                    | `GET /api/desconocido`           |
| `429`  | Rate limit superado (100 req/IP cada 15 min)                | Más de 100 solicitudes en 15 min |
| `500`  | Error interno inesperado del servidor                       | Bug en el código                 |
| `502`  | La API externa de Open-Meteo respondió con un error         | Parámetros incorrectos a la API  |
| `503`  | Sin conectividad con las APIs externas                      | Sin acceso a internet            |
| `504`  | Timeout al esperar respuesta de las APIs externas (> 8 seg) | Red lenta                        |

---

## Variables de entorno

| Variable            | Valor por defecto                                | Descripción                                  |
| ------------------- | ------------------------------------------------ | -------------------------------------------- |
| `PORT`              | `3000`                                           | Puerto en el que escucha el servidor         |
| `GEOCODING_API_URL` | `https://geocoding-api.open-meteo.com/v1/search` | URL de la Geocoding API de Open-Meteo        |
| `WEATHER_API_URL`   | `https://api.open-meteo.com/v1/forecast`         | URL de la Weather Forecast API de Open-Meteo |

Todos tienen valores por defecto, por lo que el servidor funciona sin configuración adicional.

---

## Seguridad implementada

| Medida                          | Implementación                                                 | Protege contra                                    |
| ------------------------------- | -------------------------------------------------------------- | ------------------------------------------------- |
| **Headers HTTP seguros**        | `helmet` v7                                                    | Clickjacking, MIME sniffing, XSS via headers      |
| **Sanitización de entradas**    | `express-validator` con `.escape()`                            | Cross-Site Scripting (XSS)                        |
| **Validación estricta**         | `express-validator` (tipo, longitud, existencia)               | Inyección de parámetros maliciosos                |
| **Rate limiting**               | `express-rate-limit` — 100 req/IP/15min                        | Denegación de servicio (DoS), abuso               |
| **Manejo de errores seguro**    | `errorHandler.js` — errores internos no exponen el stack trace | Fuga de información interna                       |
| **CORS configurado**            | `cors`                                                         | Control de orígenes permitidos                    |
| **Sin dependencia de API Keys** | Open-Meteo no requiere autenticación                           | No hay secretos gestionables que puedan filtrarse |

---

## Flujo interno de datos

```
Cliente (Postman / Navegador / App)
        │
        │  GET /api/weather?city=Tokyo
        ▼
┌─────────────────────────────────┐
│         app.js (Express)        │
│  Helmet → CORS → Morgan →       │
│  Rate Limiter → Validate →      │
│  Router /api                    │
└──────────────┬──────────────────┘
               │
               ▼
┌─────────────────────────────────┐
│    weather.controller.js        │
│                                 │
│  1. getCoordinates("Tokyo", 1)  │
│     └─► geocoding.service.js    │
│         GET geocoding-api...    │
│         ← { lat, lon, tz, ... } │
│                                 │
│  2. getCurrentWeather(lat, lon) │
│     └─► weather.service.js      │
│         GET api.open-meteo...   │
│         ← { current, units }    │
│                                 │
│  3. getWmoDescription(code)     │
│     └─► wmoInterpretation.js    │
│         ← "Parcialmente nublado"│
│                                 │
│  4. Construye respuesta JSON    │
└──────────────┬──────────────────┘
               │
               ▼
        HTTP 200 + JSON
```

Si ocurre un error en cualquier servicio, se lanza un `ApiError` que se propaga con `next(error)` hasta el `errorHandler.js`, que decide el código HTTP y el mensaje a devolver.

---

## Pruebas con Postman

### Configuración rápida

1. Abre Postman.
2. Crea una nueva **Collection** llamada `API Consulta Clima`.
3. Configura una variable de colección: `baseUrl = http://localhost:3000`.
4. Asegúrate de que el servidor está corriendo (`npm run dev`).

### Casos de prueba sugeridos

#### ✅ Caso 1 — Clima completo (ciudad válida)

```
GET {{baseUrl}}/api/weather?city=Tokyo
```

Resultado esperado: `200 OK` con datos de clima completos.

#### ✅ Caso 2 — Geocodificación únicamente

```
GET {{baseUrl}}/api/weather/geocode?city=Berlin
```

Resultado esperado: `200 OK` con array de hasta 5 ciudades "Berlin" de distintos países.

#### ✅ Caso 3 — Ciudad con caracteres especiales

```
GET {{baseUrl}}/api/weather?city=São Paulo
```

Resultado esperado: `200 OK` — Open-Meteo soporta búsqueda fuzzy.

#### ✅ Caso 4 — Health check

```
GET {{baseUrl}}/health
```

Resultado esperado: `200 OK` con `"success": true` y timestamp.

#### ❌ Caso 5 — Sin parámetro city (validación)

```
GET {{baseUrl}}/api/weather
```

Resultado esperado: `400 Bad Request` con array `detalles` de errores por campo.

#### ❌ Caso 6 — Ciudad demasiado corta (validación)

```
GET {{baseUrl}}/api/weather?city=X
```

Resultado esperado: `400 Bad Request` — mínimo 2 caracteres.

#### ❌ Caso 7 — Ciudad inexistente (not found)

```
GET {{baseUrl}}/api/weather?city=XYZ_Ciudad_Ficticia_999
```

Resultado esperado: `404 Not Found` con mensaje descriptivo.

#### ❌ Caso 8 — Ruta inexistente

```
GET {{baseUrl}}/api/endpoint-que-no-existe
```

Resultado esperado: `404 Not Found` con hint a `/api-docs`.

#### ✅ Caso 9 — Pronóstico 7 días (por defecto)

```
GET {{baseUrl}}/api/weather/forecast?city=Tokyo
```

Resultado esperado: `200 OK` con 7 objetos en el array `pronostico`.

#### ✅ Caso 10 — Pronóstico horizonte personalizado

```
GET {{baseUrl}}/api/weather/forecast?city=Buenos Aires&days=3
```

Resultado esperado: `200 OK` con exactamente 3 días en el pronóstico.

#### ❌ Caso 11 — Días fuera de rango (validación)

```
GET {{baseUrl}}/api/weather/forecast?city=Madrid&days=20
```

Resultado esperado: `400 Bad Request` — `days` debe estar entre 1 y 16.

#### ❌ Caso 12 — Días no numérico (validación)

```
GET {{baseUrl}}/api/weather/forecast?city=Madrid&days=abc
```

Resultado esperado: `400 Bad Request` — `days` debe ser un entero.

- **[Open-Meteo Geocoding API](https://geocoding-api.open-meteo.com/)** — Base de datos geográfica: GeoNames.
- **[Open-Meteo Weather Forecast API](https://api.open-meteo.com/)** — Modelos meteorológicos: ICON (DWD), GFS (NOAA), ARPEGE (Météo-France), IFS (ECMWF), entre otros.
- **Términos de uso**: gratuita para uso no comercial con hasta 10.000 llamadas diarias. Ver [Open-Meteo Terms](https://open-meteo.com/en/terms).

---

## Licencia

MIT — Libre para usar, modificar y distribuir.
