/**
 * Roles y catálogo de permisos (mock) para Configuración › Roles.
 * Reemplazar por un servicio HTTP: GET /roles y GET /permisos.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  App.data = App.data || {};

  /** Acciones que se pueden otorgar en cada módulo (letra con la que se guardan). */
  const ACCIONES = [['v', 'Ver'], ['c', 'Crear'], ['e', 'Editar'], ['d', 'Eliminar']];

  /** Módulos del sistema por sección: 12 módulos × 4 acciones = 48 permisos. */
  const SECCIONES = [
    ['Programación', [['promos', 'Promociones'], ['secs', 'Secciones'], ['hors', 'Horarios']]],
    ['Matrícula', [['preInsc', 'Pre Inscripción'], ['preMat', 'Pre Matrícula'], ['perm', 'Registro de permisos'], ['cambioHor', 'Cambio de horario'], ['retiros', 'Retiros por aula']]],
    ['Descuentos e Interface', [['desc', 'Descuentos y Beneficios'], ['int', 'Actualización de Interface']]],
    ['Configuración', [['usuarios', 'Usuarios'], ['roles', 'Roles']]],
  ];
  const MODULOS = SECCIONES.reduce((acc, s) => acc.concat(s[1].map((m) => m[0])), []);
  const TODAS = ACCIONES.map((a) => a[0]).join('');

  /** Instituciones en las que un rol puede operar (alcance). */
  const INSTITUCIONES = ['zegel', 'idat', 'ca', 'its'];

  /** Permisos de un rol: { módulo: 'vce' }. */
  const todos = () => MODULOS.reduce((acc, m) => Object.assign(acc, { [m]: TODAS }), {});

  const ROLES = [
    { id: 1, nombre: 'Administrador general', desc: 'Acceso total a la plataforma y a su configuración.', sistema: true, estado: 'Activo', insts: INSTITUCIONES.slice(), permisos: todos() },
    { id: 2, nombre: 'Coordinador académico', desc: 'Gestiona la programación y la matrícula.', sistema: false, estado: 'Activo', insts: INSTITUCIONES.slice(),
      permisos: { promos: 'vce', secs: 'vce', hors: 'vced', preInsc: 'vce', preMat: 'vce', perm: 'vce', cambioHor: 'vce', retiros: 'vc' } },
    { id: 3, nombre: 'Caja / Tesorería', desc: 'Administra descuentos y consulta matrículas.', sistema: false, estado: 'Activo', insts: INSTITUCIONES.slice(),
      permisos: { preInsc: 'v', preMat: 'v', perm: 'vc', retiros: 've', desc: 'vced', int: 've' } },
    { id: 4, nombre: 'Soporte TI', desc: 'Atiende cuentas de usuario e interfaces.', sistema: false, estado: 'Inactivo', insts: ['its'],
      permisos: { int: 'vce', usuarios: 'vced', roles: 'v' } },
    // Perfiles administrativos de la demo y rol operativo (los usan los usuarios de usuarios.mock.js).
    { id: 5, nombre: 'Administrador de una sede', desc: 'Opera la programación y la matrícula de su sede.', sistema: false, estado: 'Activo', insts: INSTITUCIONES.slice(),
      permisos: { promos: 'v', secs: 'v', hors: 'v', preInsc: 'vce', preMat: 'vce', perm: 'vce', cambioHor: 'vce', retiros: 'vce', desc: 'v' } },
    { id: 6, nombre: 'Administrador de múltiples sedes', desc: 'Opera la programación y la matrícula de varias sedes.', sistema: false, estado: 'Activo', insts: INSTITUCIONES.slice(),
      permisos: { promos: 'vc', secs: 'vc', hors: 'v', preInsc: 'vce', preMat: 'vce', perm: 'vce', cambioHor: 'vce', retiros: 'vce', desc: 'v' } },
    { id: 7, nombre: 'Administrador de múltiples instituciones', desc: 'Gestiona la operación académica de varias instituciones.', sistema: false, estado: 'Activo', insts: INSTITUCIONES.slice(),
      permisos: { promos: 'vce', secs: 'vce', hors: 'vce', preInsc: 'vced', preMat: 'vced', perm: 'vced', cambioHor: 'vced', retiros: 'vced', desc: 'vce', int: 'v' } },
    { id: 8, nombre: 'Asesor de matrícula', desc: 'Registra pre inscripciones y pre matrículas.', sistema: false, estado: 'Activo', insts: INSTITUCIONES.slice(),
      permisos: { preInsc: 'vc', preMat: 'vc', perm: 'v' } },
  ];

  App.data.roles = { ACCIONES, SECCIONES, MODULOS, TODAS, INSTITUCIONES, ROLES, todos };
})();
