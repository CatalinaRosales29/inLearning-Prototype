/**
 * Matrícula › Matrícula Batch › Pre - Matrícula Masiva: catálogos y búsqueda simulada.
 * La búsqueda es determinística: los mismos filtros devuelven siempre las mismas secciones.
 * En Angular: PreMatriculaService (GET /promociones-origen, POST /pre-matricula).
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  App.data = App.data || {};

  const DIVISIONES = ['Carrera Profesional', 'Cursos y Programas'];
  const PROGRAMAS = {
    'Carrera Profesional': ['Carreras Profesionales'],
    'Cursos y Programas': ['Programas de Extensión'],
  };
  /** [código, nombre] */
  const PRODUCTOS = {
    'Carrera Profesional': [
      ['0002', 'Administración de Negocios'],
      ['0003', 'Contabilidad'],
      ['0004', 'Marketing'],
      ['0001', 'Desarrollo de Sistemas de Información'],
    ],
    'Cursos y Programas': [
      ['0101', 'Ofimática Empresarial'],
      ['0102', 'Inglés para los Negocios'],
      ['0103', 'Gestión de Proyectos'],
    ],
  };
  const SEMESTRES = ['I', 'II', 'III', 'IV', 'V', 'VI'];

  /** Periodos académicos, del más reciente al más antiguo (2026-II … 2018-I). */
  const PERIODOS = [];
  for (let y = 2026; y >= 2018; y--) PERIODOS.push(y + '-II', y + '-I');

  /** Periodo inmediatamente anterior: 2019-I → 2018-II; 2019-II → 2019-I. */
  function anterior(per) {
    const [y, t] = per.split('-');
    return t === 'II' ? y + '-I' : Number(y) - 1 + '-II';
  }

  /** Secciones del periodo de origen: [sufijo, frecuencia, horario, turno, matriculados, neto] */
  const BASE = [
    ['05', 'Lun a Vie', '07:00 - 10:15', 'Mañana', 23, 13],
    ['06', 'Lun a Vie', '10:20 - 13:35', 'Mañana', 29, 18],
    ['08', 'Lun a Vie', '19:00 - 22:15', 'Noche', 31, 15],
  ];
  const ALUMNOS_DEFECTO = 60;
  const pad4 = (n) => String(n).padStart(4, '0');

  /**
   * Busca la promoción de origen (periodo anterior) y arma las opciones de destino.
   * @param {{div, prog, per, prod, sem}} f
   */
  function buscar(f) {
    const prods = PRODUCTOS[f.div] || [];
    const prod = prods.find((p) => p[0] === f.prod) || prods[0];
    const n = SEMESTRES.indexOf(f.sem) + 1 || 1;
    const num = Number(prod[0]);
    const origenPer = anterior(f.per);
    const o = ((num * 5 + n * 3) % 9) - 4; // variación determinística por producto y semestre

    const secciones = BASE.map((b, i) => ({
      id: 's' + i,
      sec: n + '.' + b[0] + '.' + origenPer,
      frec: b[1],
      hor: b[2],
      turno: b[3],
      mat: b[4] + o,
      neto: Math.max(5, b[5] + Math.round(o / 2)),
    }));

    const codigos = [prod[0], pad4(476 + num), pad4(477 + num)];
    const promos = codigos.map((c) => {
      const code = 'PL.' + c + '.' + f.sem + '.' + f.per;
      return { value: code, label: code + ' - ' + prod[1] };
    });
    const seccionesDestino = ['01', '02', '03', '04'].map((x) => n + '.' + x + '.' + f.per);

    return {
      filtros: Object.assign({}, f),
      origen: 'PL.' + prod[0] + '.' + f.sem + '.' + origenPer + ' - ' + prod[1].toUpperCase(),
      semestre: f.sem + ' SEMESTRE',
      secciones: secciones,
      promos: promos,
      seccionesDestino: seccionesDestino,
      /** Valores iniciales de cada fila: seleccionada, promoción y sección de destino, alumnos. */
      filas: secciones.reduce((acc, s, i) => {
        acc[s.id] = { sel: true, promo: promos[i % promos.length].value, sec: seccionesDestino[i], n: String(ALUMNOS_DEFECTO) };
        return acc;
      }, {}),
    };
  }

  App.data.preMatricula = {
    DIVISIONES, PROGRAMAS, PRODUCTOS, SEMESTRES, PERIODOS,
    USUARIO: 'Coord. Académico',
    CICLO: '2026-II',
    /** Filtros con los que abre la pantalla (búsqueda ya ejecutada). */
    FILTROS_INICIALES: { div: 'Carrera Profesional', prog: 'Carreras Profesionales', per: '2019-I', prod: '0002', sem: 'I' },
    buscar,
  };
})();
