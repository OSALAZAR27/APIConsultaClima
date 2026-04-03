"use strict";

/**
 * Punto de entrada del servidor HTTP.
 *
 * Responsabilidades de este archivo:
 *   1. Cargar las variables de entorno desde .env (dotenv).
 *   2. Importar la aplicación Express configurada en src/app.js.
 *   3. Arrancar el servidor HTTP en el puerto configurado.
 *   4. Manejar errores de inicio (ej. puerto ya en uso).
 *   5. Implementar Graceful Shutdown para cerrar conexiones limpiamente
 *      cuando el proceso recibe SIGTERM (Docker/Kubernetes) o SIGINT (Ctrl+C).
 *
 * La separación entre server.js y src/app.js permite hacer tests de integración
 * sobre `app` sin necesidad de abrir un puerto de red real.
 */

require("dotenv").config(); // Debe cargarse antes que cualquier otro módulo

const app = require("./src/app");
const config = require("./src/config/config");

const PORT = config.port;

// ── Arranque del servidor ──────────────────────────────────────────────────────
const server = app.listen(PORT, () => {
  console.log("");
  console.log("══════════════════════════════════════════════════");
  console.log("  API Consulta Clima — Servidor iniciado");
  console.log("══════════════════════════════════════════════════");
  console.log(`  Servidor:    http://localhost:${PORT}`);
  console.log(`  Docs:        http://localhost:${PORT}/api-docs`);
  console.log(`  Health:      http://localhost:${PORT}/health`);
  console.log(
    `  Clima:       http://localhost:${PORT}/api/weather?city=Madrid`,
  );
  console.log("══════════════════════════════════════════════════");
  console.log("");
});

// ── Manejo de errores de inicio ───────────────────────────────────────────────
server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error(
      `[ERROR] El puerto ${PORT} ya está en uso. ` +
        `Cambia la variable PORT en el archivo .env.`,
    );
  } else {
    console.error("[ERROR] Fallo al iniciar el servidor:", error.message);
  }
  process.exit(1);
});

// ── Graceful Shutdown ─────────────────────────────────────────────────────────
/**
 * Cierra el servidor limpiamente: espera a que las conexiones activas
 * terminen antes de salir, en vez de cortar abruptamente.
 *
 * @param {string} signal - Señal del sistema operativo recibida (SIGTERM / SIGINT).
 */
function gracefulShutdown(signal) {
  console.log(`\n[${signal}] Señal recibida. Cerrando el servidor...`);

  server.close(() => {
    console.log("[INFO] Todas las conexiones cerradas. Servidor detenido.");
    process.exit(0);
  });

  // Si alguna conexión no cierran en 10s, forzar salida
  setTimeout(() => {
    console.error("[WARN] Cierre forzado por timeout.");
    process.exit(1);
  }, 10_000);
}

process.on("SIGTERM", () => gracefulShutdown("SIGTERM")); // Docker / Kubernetes
process.on("SIGINT", () => gracefulShutdown("SIGINT")); // Ctrl+C en terminal

// ── Captura de excepciones no manejadas ───────────────────────────────────────
// Evita que un error inesperado en código asíncrono tire el proceso sin registro.
process.on("uncaughtException", (error) => {
  console.error("[FATAL] Excepción no capturada:", error);
  process.exit(1);
});

process.on("unhandledRejection", (reason) => {
  console.error("[FATAL] Promesa rechazada no manejada:", reason);
  process.exit(1);
});
