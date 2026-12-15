/**
 * Catálogos compartidos y datos de la sesión (mock).
 * Reemplazar por servicios HTTP al conectar el backend.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});

  App.data = App.data || {};

  App.data.session = {
    user: { name: 'Andrea Arcela', role: 'Administradora', photo: null },
    /** Usuario en formato de auditoría (como lo muestra el sistema). */
    auditUser: 'ARCELA ANDREA',
    /** Fecha de referencia del prototipo. */
    hoy: '10/12/2026',
  };

  App.data.instituciones = {
    names: { zegel: 'Zegel IPAE', idat: 'IDAT', ca: 'Corriente Alterna', its: 'ITS' },
    short: { zegel: 'Zegel', idat: 'IDAT', ca: 'Corriente Alterna', its: 'ITS' },
    /** Tarjetas de la pantalla de selección (orden del diseño). */
    cards: [
      { id: 'idat', name: 'IDAT', desc: 'Instituto de tecnología: carreras de tecnología, diseño y negocios.', car: '18 carreras', sed: '9 sedes', img: 'assets/img/banner-idat.png', col: 'var(--color-idat-600)', ring: 'var(--color-idat-200)', tint: 'var(--color-alpha-idat-8)', glow: 'var(--color-alpha-idat-32)' },
      { id: 'zegel', name: 'Zegel IPAE', desc: 'Instituto de negocios: administración, contabilidad y marketing.', car: '12 carreras', sed: '7 sedes', img: 'assets/img/banner-zegel.png', col: 'var(--color-zegel-600)', ring: 'var(--color-zegel-100)', tint: 'var(--color-alpha-zegel-8)', glow: 'var(--color-alpha-zegel-32)' },
      { id: 'ca', name: 'Corriente Alterna', desc: 'Escuela de arte y diseño: comunicación visual, moda y fotografía.', car: '8 carreras', sed: '2 sedes', img: 'assets/img/banner-corriente.png', col: 'var(--color-corriente-500)', ring: 'var(--color-corriente-100)', tint: 'var(--color-alpha-corriente-8)', glow: 'var(--color-alpha-corriente-32)' },
      { id: 'its', name: 'ITS', desc: 'Instituto técnico superior: carreras técnicas y formación continua.', car: '6 carreras', sed: '3 sedes', img: 'assets/img/banner-its.png', col: 'var(--color-its-500)', ring: 'var(--color-its-100)', tint: 'var(--color-alpha-its-8)', glow: 'var(--color-alpha-its-32)' },
    ],
  };

  App.data.notificaciones = [
    { sede: 'Lima Centro', cod: 'LCE', text: 'DSI-2026II-LCE-I alcanzó el 93% de ocupación.', time: 'Hace 12 min' },
    { sede: 'San Juan de Lurigancho', cod: 'SJL', text: 'Se asignó docente a la sección ADM-2026II-SJL-II-S02.', time: 'Hace 1 h' },
    { sede: 'Lima Centro', cod: 'LCE', text: 'La promoción DSI-2027I-LCE-I quedó programada.', time: 'Ayer' },
  ];

  /** Opciones del menú Matrícula: [id, etiqueta]. */
  App.data.matItems = [
    ['capPer', 'Captación por personas'],
    ['genCarga', 'Generación Carga Hábil'],
    ['capEmp', 'Captación por empresas'],
    ['genCargaExt', 'Generación Carga Hábil Extensión'],
    ['secPer', 'Secuencial por personas'],
    ['batch', 'Matrícula Batch'],
    ['proceso', 'Proceso de Matrícula'],
    ['traslados', 'Registro de traslados internos'],
    ['preInsc', 'Pre Inscripción / Alumnos Nuevos'],
    ['conval', 'Registro de Convalidaciones Internas'],
    ['preMat', 'Pre Matrícula'],
    ['perm', 'Registro de Permisos de Matrícula'],
    ['distSec', 'Distribución entre secciones'],
    ['distGrp', 'Distribución entre grupos'],
    ['cambioHor', 'Cambio de Horario/Frecuencia'],
  ];

  /**
   * Submódulos desplegables de la sección MATRÍCULA (debajo de «Matrícula»).
   * items: [id, etiqueta]. Consultas replica el sistema actual; en GUPTA y R.Académicos
   * las opciones están por definir (reemplazar cuando se tenga la lista real).
   */
  App.data.matSubmodulos = [
    { id: 'gupta', label: 'GUPTA', icon: 'building', items: [['gupta-pend', 'Por definir']] },
    { id: 'racad', label: 'R.Académicos', icon: 'book', items: [['racad-pend', 'Por definir']] },
    {
      id: 'cons', label: 'Consultas', icon: 'list', items: [
        ['cons-ext', 'Alumnos Matriculados en Extensión'],
        ['cons-car', 'Alumnos Matriculados en Carreras'],
        ['cons-ret', 'Seguimiento alumnos retirados por aulas'],
        ['cons-nav', 'Nuevo Avance de Ventas (Sólo Alumnos Nuevos)'],
        ['cons-av', 'Consulta de Avance de Ventas'],
        ['cons-prg', 'Programas en Ejecución con Retiro'],
      ],
    },
  ];

  /** Submódulos simulados de la sección DESCUENTOS (opciones de ejemplo). */
  App.data.descSubmodulos = [
    {
      id: 'desc', label: 'Descuentos', icon: 'gDesc', items: [
        ['desc-reg', 'Registro de descuentos'],
        ['desc-tip', 'Tipos de descuento'],
        ['desc-asig', 'Asignación por alumno'],
      ],
    },
    {
      id: 'benef', label: 'Beneficios', icon: 'gBenef', items: [
        ['benef-bec', 'Becas'],
        ['benef-conv', 'Convenios corporativos'],
        ['benef-asig', 'Asignación de beneficios'],
      ],
    },
  ];

  /** Submódulos simulados de la sección PROGRAMACIÓN, debajo de «Programación» (opciones de ejemplo). */
  App.data.progSubmodulos = [
    {
      id: 'rep', label: 'Reportes', icon: 'chart', items: [
        ['rep-ocup', 'Ocupación por sección'],
        ['rep-doc', 'Carga horaria docente'],
        ['rep-av', 'Avance de programación'],
      ],
    },
  ];

  /** Opciones del submódulo Interface (sección MATRÍCULA del menú lateral). */
  App.data.intItems = [
    ['intUpd', 'Actualización de Interface'],
  ];
})();
