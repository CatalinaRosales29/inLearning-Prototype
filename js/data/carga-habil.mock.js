/**
 * Matrícula › Generación de carga hábil: productos, criterios y alumnos simulados.
 * La lista de alumnos se genera de forma determinística (misma semilla que el prototipo).
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  App.data = App.data || {};

  const CRITERIOS = [
    ['producto', 'Por producto', 'Genera la carga de todos los alumnos de los productos elegidos.'],
    ['regular', 'Por alumno regular', 'Solo alumnos que continúan su plan sin interrupciones.'],
    ['convalidacion', 'Por convalidación alumno ingresante', 'Ingresantes con cursos convalidados.'],
    ['traslado', 'Por traslado de sedes', 'Alumnos que cambiaron de sede en el periodo.'],
    ['cambio', 'Por cambio de carrera o currícula', 'Alumnos con cambio de carrera o de plan curricular.'],
    ['reingreso', 'Por reingresos', 'Alumnos que retoman sus estudios.'],
    ['condicion', 'Cálculo del tipo de condición final del alumno', 'Actualiza la condición final sin generar carga.'],
  ];
  const PASOS = ['Criterios', 'Datos a procesar', 'Lista de alumnos', 'Resultados del proceso'];
  const DIVISIONES = ['Carrera profesional', 'Cursos y programas'];

  const AP = ['Tarazona', 'Veas', 'Martínez', 'Vásquez', 'Núñez', 'Medina', 'Malqui', 'Flores', 'Campos', 'Saravia', 'Sayán', 'Rey', 'Montes', 'Príncipe', 'Pacahuala', 'Mollo', 'Jiménez', 'Sánchez', 'Valdivia', 'Guzmán', 'Chipana', 'Huallpa', 'Yong', 'Bados', 'Cáceres', 'Espinal', 'Bocanegra', 'Ballena', 'Zacarías', 'Bravo', 'Cano', 'Salinas', 'Huesembe', 'Rojas', 'Quispe', 'Mamani', 'Torres', 'Ramírez', 'Castillo', 'Paredes'];
  const NO = ['Lisset', 'Esther', 'Lizeth', 'Ángela', 'Óscar', 'Miguel', 'Rosángela', 'Andrés', 'Flavio', 'Renato', 'Jair', 'Lorenzo', 'Lucía', 'Alejandra', 'María', 'Isabel', 'Xiomara', 'Jazmín', 'Cielo', 'Kenji', 'Daniela', 'Nicole', 'Auvin', 'Jhonatan', 'Alexis', 'Manuel', 'Carlos', 'Fernanda', 'Mackensee', 'Anamile', 'Diego', 'Valeria', 'Sebastián', 'Camila', 'Joaquín', 'Ximena'];
  const ROM = ['I', 'II', 'III', 'IV', 'V', 'VI'];

  const cache = {};

  /** Productos y alumnos de una división. [código, nombre, alumnos, plan] */
  function porDivision(div) {
    if (cache[div]) return cache[div];
    const prods = div === 'Cursos y programas'
      ? [['0101', 'Ofimática empresarial', 96, 'Plan 2024'], ['0102', 'Inglés para los negocios', 120, 'Plan 2025'], ['0103', 'Gestión de proyectos', 58, 'Plan 2024']]
      : [['0001', 'Desarrollo de Sistemas de Información', 212, 'Currículo 2025 v2'], ['0002', 'Administración de Negocios', 184, 'Currículo 2025 v2'], ['0003', 'Contabilidad', 166, 'Currículo 2023'], ['0004', 'Marketing', 174, 'Currículo 2025 v1']];
    let seed = 7919 + div.length * 131;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const pick = (a) => a[Math.floor(rnd() * a.length)];
    const stu = [];
    prods.forEach((p) => {
      for (let k = 0; k < p[2]; k++) {
        const r = rnd();
        const est = r < 0.86 ? 'OK' : 'KO';
        const obs = r < 0.86
          ? 'Carga hábil generada · ' + (5 + Math.floor(rnd() * 3)) + ' cursos'
          : r < 0.93 ? 'Tiene deuda vencida pendiente' : r < 0.97 ? 'Cursos pendientes de convalidación' : 'Sin plan curricular vigente';
        stu.push({
          id: p[0] + '-' + k, prod: p[0], prodLabel: p[0] + ' · ' + p[1],
          sec: pick(ROM) + '.0' + (1 + Math.floor(rnd() * 8)) + '.2026-II',
          code: 'PL' + (40000000 + Math.floor(rnd() * 39999999)),
          name: pick(AP) + ' ' + pick(AP) + ', ' + pick(NO) + (rnd() > 0.45 ? ' ' + pick(NO) : ''),
          est, obs,
        });
      }
    });
    const byId = {};
    stu.forEach((x) => { byId[x.id] = x; });
    cache[div] = { div, prods, stu, byId };
    return cache[div];
  }

  App.data.cargaHabil = { CRITERIOS, PASOS, DIVISIONES, porDivision };
})();
