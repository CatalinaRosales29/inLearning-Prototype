/**
 * Interface › Actualización de Interface (Proceso de Unificación de Interface): alumnos y cuotas simulados.
 * En Angular: InterfaceService (GET /alumnos?q=, GET /alumnos/:codigo/cuotas, POST /unificacion).
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  App.data = App.data || {};

  /** Estados de cuota y su tono de badge. Las cuotas «Cobrado» no se pueden unificar. */
  const ESTADOS = {
    Cobrado: 'neutral',
    Aprobado: 'info',
    Generado: 'warning',
    Unificado: 'neutral',
    'Por generar': 'neutral',
  };
  const NO_SELECCIONABLE = ['Cobrado', 'Unificado'];

  /** [código, nombre, producto, currícula, periodo, importe, vencimientos, estados, creado/actualizado] */
  const BASE = [
    ['1033691', 'MIRANDA ALCARRAZ LUIS ALBERTO', '0504 - DE GESTIÓN DE LOGÍSTICA', '0504.01 - CARRERA PROFESIONAL TÉCNICA DE GESTIÓN DE LOGÍSTICA', '2019-I', 469,
      ['17/02/2019', '17/04/2019', '17/05/2019', '17/06/2019', '17/07/2019', '17/08/2019'],
      ['Cobrado', 'Cobrado', 'Aprobado', 'Generado', 'Generado', 'Generado'], ['Mota Luera Jimy', '26/04/2019']],
    ['1029874', 'QUISPE HUAMÁN ROSA ELENA', '0002 - ADMINISTRACIÓN DE NEGOCIOS', '0002.03 - CARRERA PROFESIONAL DE ADMINISTRACIÓN DE NEGOCIOS', '2019-I', 512,
      ['15/02/2019', '15/03/2019', '15/04/2019', '15/05/2019', '15/06/2019'],
      ['Cobrado', 'Aprobado', 'Generado', 'Generado', 'Generado'], ['Salinas Rojas Karen', '12/03/2019']],
    ['1041205', 'TORRES PAREDES DIEGO ARMANDO', '0003 - CONTABILIDAD', '0003.02 - CARRERA PROFESIONAL DE CONTABILIDAD', '2019-II', 438,
      ['20/08/2019', '20/09/2019', '20/10/2019', '20/11/2019', '20/12/2019'],
      ['Cobrado', 'Cobrado', 'Cobrado', 'Generado', 'Generado'], ['Mota Luera Jimy', '02/09/2019']],
    ['1035512', 'CASTILLO MAMANI VALERIA SOFÍA', '0004 - MARKETING', '0004.01 - CARRERA PROFESIONAL DE MARKETING', '2019-I', 455,
      ['17/02/2019', '17/03/2019', '17/04/2019', '17/05/2019', '17/06/2019', '17/07/2019'],
      ['Cobrado', 'Aprobado', 'Aprobado', 'Generado', 'Generado', 'Generado'], ['Bravo Cano Martín', '05/03/2019']],
    ['1027730', 'RAMÍREZ FLORES JOAQUÍN ANDRÉS', '0504 - DE GESTIÓN DE LOGÍSTICA', '0504.01 - CARRERA PROFESIONAL TÉCNICA DE GESTIÓN DE LOGÍSTICA', '2018-II', 469,
      ['17/08/2018', '17/09/2018', '17/10/2018', '17/11/2018'],
      ['Cobrado', 'Cobrado', 'Cobrado', 'Cobrado'], ['Salinas Rojas Karen', '20/08/2018']],
  ];

  const ALUMNOS = BASE.map((b) => ({
    codigo: b[0],
    nombre: b[1],
    label: b[0] + ' - ' + b[1],
    producto: b[2],
    curricula: b[3],
    periodo: b[4],
    cuotas: b[6].map((venc, i) => ({ n: i + 1, doc: 'BOLETA', importe: b[5], venc: venc, est: b[7][i] })),
    creado: { por: b[8][0], fecha: b[8][1] },
    actualizado: { por: b[8][0], fecha: b[8][1] },
  }));

  App.data.interfaz = {
    ESTADOS, NO_SELECCIONABLE, ALUMNOS,
    USUARIO: 'Coord. Académico',
    CICLO: '2026-II',
    porCodigo: (c) => ALUMNOS.find((a) => a.codigo === c) || null,
  };
})();
