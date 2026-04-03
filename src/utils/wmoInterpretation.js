"use strict";

/**
 * Tabla de interpretación de códigos WMO (World Meteorological Organization).
 *
 * La Weather Forecast API de Open-Meteo devuelve un campo `weather_code` con un
 * valor numérico estándar WMO que describe el estado del tiempo actual.
 * Este módulo traduce ese código a una descripción textual en español.
 *
 * Referencia oficial: https://open-meteo.com/en/docs — tabla "WMO Weather
 * interpretation codes (WW)".
 *
 * @module wmoInterpretation
 */

/**
 * Mapa completo de códigos WMO a descripciones en español.
 * @type {Object.<number, string>}
 */
const WMO_DESCRIPTIONS = Object.freeze({
  // ── Cielo despejado / nubosidad ──────────────────────────────────
  0: "Cielo despejado",
  1: "Principalmente despejado",
  2: "Parcialmente nublado",
  3: "Nublado",

  // ── Niebla ───────────────────────────────────────────────────────
  45: "Niebla",
  48: "Niebla con escarcha",

  // ── Llovizna ─────────────────────────────────────────────────────
  51: "Llovizna ligera",
  53: "Llovizna moderada",
  55: "Llovizna intensa",
  56: "Llovizna helada ligera",
  57: "Llovizna helada intensa",

  // ── Lluvia ───────────────────────────────────────────────────────
  61: "Lluvia ligera",
  63: "Lluvia moderada",
  65: "Lluvia fuerte",
  66: "Lluvia helada ligera",
  67: "Lluvia helada fuerte",

  // ── Nevada ───────────────────────────────────────────────────────
  71: "Nevada ligera",
  73: "Nevada moderada",
  75: "Nevada intensa",
  77: "Granizo de nieve",

  // ── Chubascos ────────────────────────────────────────────────────
  80: "Chubascos ligeros",
  81: "Chubascos moderados",
  82: "Chubascos intensos",
  85: "Chubascos de nieve ligeros",
  86: "Chubascos de nieve intensos",

  // ── Tormentas eléctricas ─────────────────────────────────────────
  95: "Tormenta eléctrica",
  96: "Tormenta eléctrica con granizo ligero",
  99: "Tormenta eléctrica con granizo intenso",
});

/**
 * Devuelve la descripción textual en español para un código WMO dado.
 *
 * Si el código no figura en la tabla (lo cual no debería ocurrir con la API de
 * Open-Meteo), retorna un mensaje genérico en lugar de lanzar un error, para
 * no interrumpir la respuesta principal.
 *
 * @param {number} code - Código numérico WMO del estado meteorológico.
 * @returns {string} Descripción del estado del tiempo en español.
 */
function getWmoDescription(code) {
  return (
    WMO_DESCRIPTIONS[code] ??
    `Estado del tiempo no reconocido (código WMO: ${code})`
  );
}

module.exports = { getWmoDescription, WMO_DESCRIPTIONS };
