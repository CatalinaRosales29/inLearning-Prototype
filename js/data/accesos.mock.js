/**
 * Sedes por institución y perfiles administrativos (mock).
 * Única fuente de los permisos: para cambiar qué ve o qué hace un perfil se edita solo este archivo.
 * En Angular / backend: GET /instituciones/:id/sedes y los permisos que devuelva el login.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  App.data = App.data || {};

  /** [código, nombre, matriculados, factor de morosidad]. Nombres y cifras de demostración. */
  const SEDES = {
    zegel: [
      ['LCE', 'Lima Centro', 1286, 0.8], ['IND', 'Independencia', 920, 1.05], ['SJL', 'San Juan de Lurigancho', 812, 1.25],
      ['ATE', 'Ate', 602, 1.35], ['AQP', 'Arequipa', 470, 0.7], ['LNO', 'Lima Norte', 412, 1.1], ['CAL', 'Callao', 310, 0.95],
    ],
    idat: [
      ['LCE', 'Lima Centro', 1620, 0.85], ['LNO', 'Lima Norte', 1180, 1.1], ['SJL', 'San Juan de Lurigancho', 940, 1.2],
      ['ATE', 'Ate', 780, 1.3], ['CAL', 'Callao', 610, 0.95], ['AQP', 'Arequipa', 540, 0.75], ['CHI', 'Chiclayo', 430, 1],
      ['PIU', 'Piura', 390, 0.9], ['TRU', 'Trujillo', 350, 1.05],
    ],
    ca: [['MIR', 'Miraflores', 980, 0.8], ['MAG', 'Magdalena', 640, 1.1]],
    its: [['LCE', 'Lima Centro', 1120, 0.9], ['SMI', 'San Miguel', 760, 1.1], ['AQP', 'Arequipa', 540, 1]],
  };

  /**
   * Perfiles. alcance: '*' = todo; por institución, '*' = todas sus sedes o la lista de sedes asignadas.
   * modulos: pestañas habilitadas · sinOpciones: opciones de menú bloqueadas · acciones: permisos de escritura.
   * Los procesos que afectan a toda la institución (Interface, Matrícula Batch) no se habilitan
   * a los perfiles por sede; Configuración es una acción de nivel general.
   */
  const PERFILES = [
    {
      id: 'general', label: 'Administrador general', nombre: 'Andrea Arcela', email: 'admin@inlearning.edu.pe', audit: 'ARCELA ANDREA',
      alcance: '*',
      modulos: ['Dashboard', 'Programación', 'Matrícula', 'Interface', 'Descuentos', 'Configuración'],
      sinOpciones: [], acciones: ['promo.crear', 'perm.eliminar'],
    },
    {
      id: 'sede', label: 'Administrador de una sede', nombre: 'Carlos Medina', email: 'sede@inlearning.edu.pe', audit: 'MEDINA CARLOS',
      alcance: { zegel: ['Lima Centro'] },
      modulos: ['Dashboard', 'Programación', 'Matrícula', 'Descuentos'],
      sinOpciones: ['batch'], acciones: [],
    },
    {
      id: 'multisede', label: 'Administrador de múltiples sedes', nombre: 'Rosa Salinas', email: 'multisede@inlearning.edu.pe', audit: 'SALINAS ROSA',
      alcance: { zegel: ['Lima Centro', 'Lima Norte', 'Callao'] },
      modulos: ['Dashboard', 'Programación', 'Matrícula', 'Descuentos'],
      sinOpciones: ['batch'], acciones: ['promo.crear'],
    },
    {
      id: 'multiinst', label: 'Administrador de múltiples instituciones', nombre: 'Jorge Paredes', email: 'instituciones@inlearning.edu.pe', audit: 'PAREDES JORGE',
      alcance: { idat: '*', zegel: '*' },
      modulos: ['Dashboard', 'Programación', 'Matrícula', 'Interface', 'Descuentos'],
      sinOpciones: [], acciones: ['promo.crear', 'perm.eliminar'],
    },
  ];

  App.data.accesos = { SEDES, PERFILES };
})();
