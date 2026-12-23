/**
 * Dashboard de dirección: indicadores consolidados de los 4 institutos.
 * En Angular: GET /direccion/dashboard?periodo=&inst=.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  App.data = App.data || {};

  App.data.direccion = {
    periodos: ['2026-II', '2026-I', '2025-II'],
    /** Filtro «Instituto»: «todos» es el consolidado. */
    institutos: [
      ['todos', 'Todos (consolidado)'], ['idat', 'IDAT'], ['zegel', 'Zegel IPAE'], ['ca', 'Corriente Alterna'], ['its', 'ITS'],
    ],
    /** Color de cada instituto: token oficial de la escala 500. */
    color: { idat: 'var(--color-idat-500)', zegel: 'var(--color-zegel-500)', ca: 'var(--color-corriente-500)', its: 'var(--color-its-500)' },
    nombre: { idat: 'IDAT', zegel: 'Zegel IPAE', ca: 'Corriente Alterna', its: 'ITS' },

    /** delta: variación frente al periodo anterior · mejor: dirección favorable · unidad: '%' o 'pp'. */
    /** desercion y meta (%): la meta es la deserción mensual máxima esperada; por encima, el dato se muestra en rojo (supuesto del prototipo). */
    kpis: [
      { label: 'Estudiantes matriculados', value: '41,280', icon: 'secs', delta: 4.0, unidad: '%', mejor: 'sube' },
      { label: 'Morosidad', value: '11.8%', icon: 'calendar', delta: -0.8, unidad: 'pp', mejor: 'baja' },
      { label: 'Asistencia promedio', value: '88%', icon: 'check', delta: 1.0, unidad: 'pp', mejor: 'sube' },
      { label: 'Estudiantes en riesgo', value: '1,033', icon: 'errCircle', desercion: 6.2, meta: 6.0 },
    ],
    vs: '2026-I',

    matriculados: [['idat', 16420], ['zegel', 12850], ['ca', 4380], ['its', 7630]],
    morosidad: [['idat', 10.4], ['zegel', 13.9], ['ca', 9.1], ['its', 12.7]],

    /** Deserción mensual (%) de junio a noviembre; delta = noviembre − junio, en pp. */
    mesesDesercion: ['Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov'],
    mesesLargos: ['Junio', 'Julio', 'Agosto', 'Setiembre', 'Octubre', 'Noviembre'],
    desercion: {
      idat: [7.2, 7.0, 6.6, 6.2, 5.9, 5.6],
      zegel: [8.1, 7.9, 7.6, 7.4, 7.1, 6.8],
      ca: [5.6, 5.4, 5.3, 5.1, 5.0, 4.9],
      its: [8.4, 8.0, 7.9, 7.7, 7.5, 7.4],
    },

    /**
     * inst: id del instituto o 'todos' · tono: ko (Prioridad) · warn (Revisar) · ok (Positivo).
     * accion: recomendación del pie; 'ir' lleva a la sección indicada. El tablero las ordena por urgencia.
     */
    alertas: [
      { inst: 'zegel', tono: 'warn', etiqueta: 'Revisar', titulo: 'Morosidad de 13.9%', texto: 'La más alta de los 4 institutos.', accion: 'Sugerido: recordatorio automático 3 días antes del vencimiento' },
      { inst: 'idat', tono: 'ko', etiqueta: 'Prioridad', titulo: '420 estudiantes en riesgo académico', texto: 'Promedio menor a 13 o asistencia cerca del 70%.', accion: 'Sugerido: tutoría preventiva' },
      { inst: 'todos', tono: 'ok', etiqueta: 'Positivo', titulo: 'La deserción bajó en los 4 institutos', texto: 'Tendencia descendente en los últimos 6 meses.', accion: 'Ver evolución mensual', ir: 'dd-desercion' },
    ],
  };
})();
