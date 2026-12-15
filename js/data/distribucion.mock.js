/**
 * Distribución entre grupos: promociones, grupos (aula y capacidad) y alumnos simulados.
 * En Angular: DistribucionService (GET /promociones, GET /promociones/:id/grupos, PUT /promociones/:id/distribucion).
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  App.data = App.data || {};

  const APELLIDOS = ['ALVARADO', 'BENITES', 'CÁRDENAS', 'DÍAZ', 'ESPINOZA', 'FLORES', 'GUTIÉRREZ', 'HUAMÁN', 'INGA', 'JIMÉNEZ', 'LEÓN', 'MAMANI', 'NÚÑEZ',
    'OCHOA', 'PAREDES', 'QUISPE', 'RAMÍREZ', 'SALAZAR', 'TORRES', 'URBINA', 'VARGAS', 'YUPANQUI', 'ZEVALLOS'];
  const NOMBRES = ['ANA LUCÍA', 'BRUNO ALONSO', 'CAMILA SOFÍA', 'DIEGO ARMANDO', 'ELENA ROSA', 'FABIÁN JESÚS', 'GABRIELA INÉS', 'HÉCTOR LUIS', 'KAREN MILAGROS',
    'JORGE ANDRÉS', 'LUZ MARINA', 'MARTÍN EDUARDO', 'NICOLE ANDREA', 'PEDRO PABLO', 'VALERIA JAZMÍN', 'SEBASTIÁN JOEL', 'XIMENA PAOLA'];

  let n = 0;
  /** Alumnos con código y nombre únicos, ordenados por apellidos. */
  function alumnos(total) {
    return Array.from({ length: total }, () => {
      const i = n++;
      const ap = APELLIDOS[i % 23] + ' ' + APELLIDOS[(i * 7 + 4 + Math.floor(i / 23)) % 23];
      return { codigo: String(1033207 + i * 37), nombre: ap + ' ' + NOMBRES[(i * 5) % 17] };
    }).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }

  /** [código de producto, nombre, semestre, periodo, sede, [[grupo, aula, capacidad, alumnos]]] */
  const BASE = [
    ['0002', 'Administración de Negocios', 'I', '2019-I', 'Lima Centro', [['01', 'PL52', 30, 30], ['02', 'PL54', 30, 11], ['03', 'PL55', 30, 4], ['04', 'PL56', 30, 28]]],
    ['0002', 'Administración de Negocios', 'I', '2019-II', 'Lima Centro', [['01', 'PL51', 35, 22], ['02', 'PL53', 35, 18], ['03', 'PL54', 30, 9]]],
    ['0003', 'Contabilidad', 'II', '2019-II', 'Independencia', [['01', 'IN21', 30, 26], ['02', 'IN22', 30, 12]]],
    ['0004', 'Marketing', 'I', '2019-II', 'Lima Norte', [['01', 'LN11', 25, 25], ['02', 'LN12', 25, 14], ['03', 'LN14', 25, 0]]],
    ['0001', 'Desarrollo de Sistemas de Información', 'III', '2019-II', 'Arequipa', [['01', 'AQ31', 28, 19], ['02', 'AQ32', 28, 7]]],
  ];

  const PROMOCIONES = BASE.map(([cod, nombre, sem, per, sede, grupos]) => {
    const id = 'PL.' + cod + '.' + sem + '.' + per;
    return {
      id: id, label: id + ' - ' + nombre, sede: sede, periodo: per,
      grupos: grupos.map(([g, aula, cap, total]) => ({ id: sem + '.' + g + '.' + per, aula: 'AULA-' + aula, cap: cap, alumnos: alumnos(total) })),
    };
  });

  App.data.distribucion = { PROMOCIONES };
})();
