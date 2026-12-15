/**
 * Formateo y utilidades puras (sin DOM). Candidatas a Pipes de Angular.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});

  const MESES_ABR = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

  App.format = {
    /** '09/12/2026' -> '09 dic. 2026' (también dentro de textos). */
    dates: function (v) {
      return String(v == null ? '' : v).replace(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/g, (m, d, mo, y) => {
        const i = Number(mo) - 1;
        return i >= 0 && i < 12 ? d.padStart(2, '0') + ' ' + MESES_ABR[i] + '. ' + y : m;
      });
    },

    /** Número con separador de miles en-US (1,240). */
    num: (n) => Number(n).toLocaleString('en-US'),

    /** Guiones opcionales entre sílabas (&shy;): «Independencia» parte como «Indepen-dencia» solo si no cabe. Palabras de 8+ letras. */
    silabas: (t) => String(t || '').replace(/\p{L}{8,}/gu, (w) => w.replace(
      /(?<=\p{L}{2})(?!(?<=[bcfgpl])l|(?<=[bcdfgptr])r|(?<=c)h)(?=(?:ch|ll|rr|qu|[bcfgp]l|[bcdfgpt]r|[b-df-hj-np-tv-zñ])[aeiouáéíóú])/gu, '\u00AD')),

    /** Iniciales: alumnos «Apellidos, Nombres»; empresas por palabras en mayúscula. */
    initials: function (name, isAlumno) {
      if (isAlumno) {
        const parts = name.split(',');
        return (((parts[0] || '').trim()[0] || '') + ((parts[1] || '').trim()[0] || '')).toUpperCase();
      }
      return name
        .split(' ')
        .filter((x) => /^[A-ZÁÉÍÓÚÑ]/.test(x))
        .slice(0, 2)
        .map((x) => x[0])
        .join('');
    },

    /** Normaliza para búsquedas: sin tildes ni mayúsculas. */
    norm: (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim(),
  };
})();
