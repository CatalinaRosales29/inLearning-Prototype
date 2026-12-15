/**
 * Matrícula › Pre-Matrícula / Alumnos Nuevos: alumnos registrados, promociones, secciones,
 * cursos, tarifas, empresas y descuentos simulados.
 * En Angular: PreInscripcionService (GET /alumnos-nuevos?q=, GET /promociones?servicio=,
 * GET /tarifas, POST /pre-matriculas).
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  App.data = App.data || {};

  /** Servicios (PRODUCT) con sus cursos del primer ciclo. */
  const SERVICIOS = {
    '0001': {
      label: '0001 - DESARROLLO DE SISTEMAS DE INFORMACIÓN',
      cursos: [
        ['DSI101', 'Fundamentos de Programación'],
        ['DSI102', 'Matemática para la Computación'],
        ['DSI103', 'Arquitectura de Computadoras'],
        ['DSI104', 'Comunicación Efectiva'],
        ['DSI105', 'Ofimática Empresarial'],
        ['DSI106', 'Desarrollo Personal'],
      ],
    },
    '0002': {
      label: '0002 - ADMINISTRACIÓN DE NEGOCIOS',
      cursos: [
        ['ADN101', 'Fundamentos de Administración'],
        ['ADN102', 'Matemática Financiera'],
        ['ADN103', 'Contabilidad General'],
        ['ADN104', 'Comunicación Efectiva'],
        ['ADN105', 'Economía Empresarial'],
      ],
    },
    '0504': {
      label: '0504 - GESTIÓN DE LOGÍSTICA',
      cursos: [
        ['LOG101', 'Introducción a la Logística'],
        ['LOG102', 'Gestión de Almacenes'],
        ['LOG103', 'Matemática Aplicada'],
        ['LOG104', 'Comunicación Efectiva'],
        ['LOG105', 'Ofimática Empresarial'],
        ['LOG106', 'Desarrollo Personal'],
      ],
    },
  };

  /** Promociones por servicio, cada una con sus secciones [id, inicio, fin, horario]. */
  const PROMOCIONES = {
    '0001': [
      { id: 'PL.0001.I.2026-II', sede: 'Lima Centro', label: 'PL.0001.I.2026-II - Desarrollo de Sistemas (Lima Centro)', secciones: [
        ['1.01.2026-II', '17/08/2026', '12/12/2026', 'Lun a Vie · 07:00 - 10:15'],
        ['1.02.2026-II', '17/08/2026', '12/12/2026', 'Lun a Vie · 10:20 - 13:35'],
        ['1.03.2026-II', '17/08/2026', '12/12/2026', 'Lun a Vie · 19:00 - 22:15'],
      ] },
      { id: 'PL.0001.I.2026-II.SJL', sede: 'San Juan de Lurigancho', label: 'PL.0001.I.2026-II - Desarrollo de Sistemas (San Juan de Lurigancho)', secciones: [
        ['1.01.2026-II', '24/08/2026', '19/12/2026', 'Lun a Vie · 08:00 - 11:15'],
        ['1.02.2026-II', '24/08/2026', '19/12/2026', 'Sáb y Dom · 08:00 - 14:00'],
      ] },
      { id: 'PL.0001.I.2026-II.LNO', sede: 'Lima Norte', label: 'PL.0001.I.2026-II - Desarrollo de Sistemas (Lima Norte)', secciones: [
        ['1.01.2026-II', '17/08/2026', '12/12/2026', 'Lun a Vie · 07:00 - 10:15'],
        ['1.02.2026-II', '17/08/2026', '12/12/2026', 'Lun a Vie · 19:00 - 22:15'],
      ] },
    ],
    '0002': [
      { id: 'PL.0002.I.2026-II', sede: 'Lima Centro', label: 'PL.0002.I.2026-II - Administración de Negocios (Lima Centro)', secciones: [
        ['1.01.2026-II', '17/08/2026', '12/12/2026', 'Lun a Vie · 07:00 - 10:15'],
        ['1.02.2026-II', '17/08/2026', '12/12/2026', 'Lun a Vie · 19:00 - 22:15'],
      ] },
    ],
    '0504': [
      { id: 'PL.0504.I.2026-II', sede: 'Independencia', label: 'PL.0504.I.2026-II - Gestión de Logística (Independencia)', secciones: [
        ['1.01.2026-II', '17/08/2026', '12/12/2026', 'Lun a Vie · 07:00 - 10:15'],
        ['1.02.2026-II', '17/08/2026', '12/12/2026', 'Lun a Vie · 19:00 - 22:15'],
      ] },
    ],
  };

  /** Alumnos nuevos registrados (aún sin pre-matrícula). */
  const BASE = [
    ['2026104512', 'GUTIÉRREZ SALAZAR CAMILA ANDREA', '0001', 'M-2026-008731', 'DNI', '74125896', 'Av. Arequipa 1450, Dpto. 302', 'Lince', 'Lima Centro'],
    ['2026104588', 'HUAMANÍ ROJAS BRUNO ALEJANDRO', '0001', 'M-2026-008764', 'DNI', '72589631', 'Jr. Las Begonias 233', 'San Juan de Lurigancho', 'San Juan de Lurigancho'],
    ['2026104603', 'PALACIOS VEGA XIMENA LUCÍA', '0002', 'M-2026-008770', 'DNI', '70321458', 'Calle Los Pinos 118', 'Miraflores', 'Lima Centro'],
    ['2026104671', 'QUISPE CONDORI JHON EDWARD', '0504', 'M-2026-008792', 'CE', '001478523', 'Av. Túpac Amaru 3021', 'Independencia', 'Independencia'],
    ['2026104702', 'SOTO MENDOZA VALERIA SOFÍA', '0001', 'M-2026-008811', 'DNI', '76984512', 'Av. Brasil 2280', 'Pueblo Libre', 'Lima Norte'],
  ];

  const ALUMNOS = BASE.map((b) => ({
    codigo: b[0],
    nombre: b[1],
    label: b[0] + ' - ' + b[1],
    servicio: b[2],
    nroMatricula: b[3],
    estado: 'REGISTRADO',
    doc: { tipo: b[4], num: b[5] },
    direccion: b[6],
    distrito: b[7],
    sede: b[8],
  }));

  const CONDICIONES = ['Contado', 'Fraccionado'];
  /** Cuotas posibles según la condición de pago. */
  const CUOTAS = { Contado: ['1'], Fraccionado: ['2', '3', '4', '5'] };
  const EMPRESAS = [
    { id: '', label: 'Sin empresa', ruc: '' },
    { id: 'alicorp', label: 'Alicorp S.A.A.', ruc: '20100055237', dir: 'Av. Argentina 4793', dist: 'Carmen de la Legua' },
    { id: 'backus', label: 'Unión de Cervecerías Backus y Johnston S.A.A.', ruc: '20100113610', dir: 'Av. Nicolás Ayllón 3986', dist: 'Ate' },
    { id: 'graña', label: 'Graña y Montero S.A.A.', ruc: '20332600592', dir: 'Av. Paseo de la República 4675', dist: 'Surquillo' },
  ];
  const DISTRITOS = ['Ate', 'Carmen de la Legua', 'Independencia', 'Lince', 'Miraflores', 'Pueblo Libre', 'San Juan de Lurigancho', 'Surquillo'];

  /** Tarifa del ciclo: matrícula + pensión (en cuotas). */
  const TARIFA = { matricula: 250, pension: 2345 };

  /** Descuentos disponibles: [id, nombre, condición, % sobre la pensión]. */
  const DESCUENTOS = [
    ['pronto', 'Descuento pronto pago', 'Pago de la pensión completa antes del inicio de clases.', 5],
    ['convenio', 'Convenio empresarial', 'Alumno derivado por una empresa con convenio vigente.', 10],
    ['prepago', 'Pre pago', 'Pago adelantado de la matrícula al registrar la pre-matrícula.', 3],
  ];

  App.data.preInscripcion = {
    SERVICIOS, PROMOCIONES, ALUMNOS, CONDICIONES, CUOTAS, EMPRESAS, DISTRITOS, TARIFA, DESCUENTOS,
    USUARIO: 'Coord. Académico',
    CICLO: '2026-II',
    porCodigo: (c) => ALUMNOS.find((a) => a.codigo === c) || null,
  };
})();
