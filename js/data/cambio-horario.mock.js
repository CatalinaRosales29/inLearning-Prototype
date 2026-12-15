/**
 * Cambio de Horario / Frecuencia: alumnos matriculados, cursos y bloques horarios simulados.
 * Cada sección dicta todos los cursos del programa sin cruces entre sí; un curso se puede llevar en otra sección.
 * En Angular: CambioHorarioService (GET /matriculados?q=, GET /cursos/:id/bloques, PUT /matriculas/:codigo/horarios).
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  App.data = App.data || {};

  const PERIODO = '2026-II';
  const INICIO = '17/08/2026';

  /** Secciones: [número, turno, desplazamiento de la frecuencia, aula]. */
  const SECCIONES = [['01', 'Mañana', 0, 'PL52'], ['02', 'Mañana', 1, 'PL54'], ['03', 'Tarde', 0, 'PL55'], ['04', 'Noche', 0, 'PL56']];

  /** Horas por turno: primer bloque, segundo bloque, bloque largo (viernes) y sábado. */
  const HORAS = {
    'Mañana': [['07:00', '08:30'], ['08:45', '10:15'], ['07:00', '10:15'], ['08:00', '11:15']],
    Tarde: [['13:00', '14:30'], ['14:45', '16:15'], ['13:00', '16:15'], ['13:00', '16:15']],
    Noche: [['19:00', '20:30'], ['20:45', '22:15'], ['19:00', '22:15'], ['17:00', '20:15']],
  };
  /** Frecuencias: [días, índice en HORAS]. */
  const FRECUENCIAS = [[['Lun', 'Mié'], 0], [['Lun', 'Mié'], 1], [['Mar', 'Jue'], 0], [['Mar', 'Jue'], 1], [['Vie'], 2], [['Sáb'], 3]];

  const DOCENTES = ['Rosa Medina Salas', 'Julio Cáceres Ponce', 'Patricia Lozano Ríos', 'Marco Villanueva Soto', 'Elena Bustamante Cruz', 'Óscar Tello Ramos', 'Carmen Ibáñez Luna'];

  /** [código, nombre, semestre, [[código de curso, curso]]] */
  const PROGRAMAS = [
    ['0002', 'Administración de Negocios', 'I', [
      ['ADN101', 'Fundamentos de Administración'], ['ADN102', 'Matemática Financiera'], ['ADN103', 'Contabilidad General'],
      ['ADN104', 'Comunicación Efectiva'], ['ADN105', 'Economía Empresarial'],
    ]],
    ['0001', 'Desarrollo de Sistemas de Información', 'II', [
      ['DSI201', 'Programación Orientada a Objetos'], ['DSI202', 'Base de Datos'], ['DSI203', 'Redes y Conectividad'],
      ['DSI204', 'Estadística Aplicada'], ['DSI205', 'Diseño de Interfaces'], ['DSI206', 'Inglés Técnico'],
    ]],
    ['0003', 'Contabilidad', 'I', [
      ['CON101', 'Contabilidad Básica'], ['CON102', 'Matemática Aplicada'], ['CON103', 'Legislación Tributaria'], ['CON104', 'Ofimática Empresarial'],
    ]],
  ].map(([cod, nombre, sem, cursos], p) => {
    const secId = (n) => sem + '.' + n + '.' + PERIODO;
    return {
      cod: cod,
      promocion: 'PL.' + cod + '.' + sem + '.' + PERIODO + ' - ' + nombre,
      secciones: SECCIONES.map(([n, turno]) => ({ id: secId(n), turno: turno })),
      cursos: cursos.map(([id, curso], i) => ({
        id: id,
        nombre: curso,
        bloques: SECCIONES.map(([n, turno, salto, aula], s) => {
          const [dias, h] = FRECUENCIAS[(i + salto) % FRECUENCIAS.length];
          return {
            sec: secId(n), turno: turno, dias: dias, ini: HORAS[turno][h][0], fin: HORAS[turno][h][1],
            aula: 'AULA-' + aula, docente: DOCENTES[(p * 2 + i * 3 + s) % DOCENTES.length],
            // La sección 02 de Contabilidad no tiene vacantes en un curso; el resto varía entre 2 y 14.
            vac: p === 2 && s === 1 && i === 1 ? 0 : 2 + ((i * 5 + s * 4 + p) % 13),
          };
        }),
      })),
    };
  });

  /** [nombres, apellidos, DNI, programa, sección, sede, condición, { curso: condición }] */
  const ALUMNOS = [
    ['Liam', 'Pineda Castañeda', '74120021', '0002', '01', 'Lima Centro', 'Promovido', {}],
    ['Camila Andrea', 'Rojas Villanueva', '72458813', '0002', '04', 'Lima Centro', 'Promovido', { ADN102: 'Segunda matrícula' }],
    ['Diego Armando', 'Torres Huamán', '70933451', '0001', '01', 'Lima Norte', 'Promovido', {}],
    ['Valeria Sofía', 'Castillo Mendoza', '76210987', '0001', '03', 'Independencia', 'Promovido', { DSI204: 'Segunda matrícula' }],
    ['Jhon Edward', 'Quispe Condori', '71584206', '0003', '01', 'Lima Centro', 'Promovido', {}],
    ['Ximena Lucía', 'Pineda Salazar', '73901164', '0003', '03', 'Callao', 'Promovido', {}],
  ].map(([nom, ape, dni, prog, sec, sede, condicion, especiales]) => {
    const programa = PROGRAMAS.find((p) => p.cod === prog);
    return {
      codigo: 'PL' + dni, nombre: nom + ' ' + ape, label: nom + ' ' + ape + ' - PL' + dni, detalle: 'DNI ' + dni,
      programa: programa, seccion: programa.secciones.find((x) => x.id.split('.')[1] === sec).id, sede: sede,
      periodo: PERIODO, inicio: INICIO, condicion: condicion, estados: ['Matriculado', 'Normal'], especiales: especiales,
    };
  });

  App.data.cambioHorario = { ALUMNOS };
})();
