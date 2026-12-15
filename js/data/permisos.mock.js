/**
 * Matrícula › Registro de permisos: alumnos, empresas, catálogo y registros iniciales (mock).
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  App.data = App.data || {};

  const SEDES_M = ['Lima Norte', 'Lima Centro', 'Independencia', 'San Juan de Lurigancho', 'Arequipa'];
  const DIVISIONES = {
    'Carrera profesional': ['Desarrollo de Sistemas de Información', 'Administración de Empresas', 'Contabilidad', 'Marketing'],
    'Cursos y programas': ['Ofimática empresarial', 'Inglés para los negocios', 'Gestión de proyectos'],
    'Formación continua': ['Diplomado en Finanzas', 'Diplomado en Analítica de Datos'],
  };
  const PERIODOS_M = ['2026-II', '2027-I', '2027-II'];

  const ALUMNOS = [
    { code: 'U20231045', name: 'Quispe Ramos, Lucía Fernanda', sede: 'Lima Norte', division: 'Carrera profesional', programa: 'Desarrollo de Sistemas de Información' },
    { code: 'U20220871', name: 'Huamán Torres, Diego Armando', sede: 'Lima Centro', division: 'Carrera profesional', programa: 'Administración de Empresas' },
    { code: 'U20240312', name: 'Salazar Vega, María José', sede: 'Independencia', division: 'Carrera profesional', programa: 'Contabilidad' },
    { code: 'U20210598', name: 'Rojas Paredes, Kevin Alonso', sede: 'San Juan de Lurigancho', division: 'Carrera profesional', programa: 'Marketing' },
    { code: 'U20250044', name: 'Mendoza Chávez, Andrea Sofía', sede: 'Lima Norte', division: 'Cursos y programas', programa: 'Ofimática empresarial' },
    { code: 'U20230987', name: 'Flores Ccahuana, Jhon Paul', sede: 'Lima Centro', division: 'Carrera profesional', programa: 'Desarrollo de Sistemas de Información' },
    { code: 'U20220456', name: 'Castillo Núñez, Valeria', sede: 'Arequipa', division: 'Formación continua', programa: 'Diplomado en Finanzas' },
  ];
  const EMPRESAS = [
    { code: '20512345671', name: 'Inversiones Andinas S.A.C.', sub: 'Servicios financieros' },
    { code: '20601234889', name: 'Textil del Sur S.A.', sub: 'Manufactura' },
    { code: '20487654320', name: 'Grupo Logístico Pacífico S.A.C.', sub: 'Logística' },
    { code: '20555123407', name: 'Constructora Los Olivos E.I.R.L.', sub: 'Construcción' },
    { code: '20609876512', name: 'Agroexport Ica S.A.', sub: 'Agroindustria' },
  ];
  const CATALOGO = [
    { code: 'PM01', name: 'Matrícula extemporánea', desc: 'Registrar la matrícula fuera del cronograma oficial.' },
    { code: 'PM02', name: 'Matrícula con deuda pendiente', desc: 'Habilita la matrícula aunque existan cuotas vencidas.' },
    { code: 'PM03', name: 'Exceso de créditos', desc: 'Permite superar el máximo de créditos del ciclo.' },
    { code: 'PM04', name: 'Cruce de horarios', desc: 'Acepta cursos con horarios superpuestos.' },
    { code: 'PM05', name: 'Curso sin prerrequisito', desc: 'Exonera el requisito previo de un curso.' },
    { code: 'PM06', name: 'Matrícula en otra sede', desc: 'Registrar cursos en una sede distinta a la de origen.' },
    { code: 'PM07', name: 'Reincorporación', desc: 'Retorno tras retiro o reserva fuera de plazo.' },
    { code: 'PM08', name: 'Convenio empresarial', desc: 'Matrícula financiada por una empresa con convenio.' },
  ];

  /** Variantes del formulario «Nuevo permiso» (Configuración). */
  const VARIANTS = [
    { id: 'asistente', name: 'Asistente en modal', desc: 'Cuatro pasos con la columna de pasos a la izquierda, en una ventana sobre el listado.', ventaja: 'Guía paso a paso: ideal para quien registra por primera vez.' },
    { id: 'pagina', name: 'Página completa con secciones', desc: 'Una sola vista con Solicitante, Datos académicos, Permisos y Observación, y un resumen fijo a la derecha.', ventaja: 'Todo a la vista y el botón Grabar siempre visible en el resumen.' },
    { id: 'drawer', name: 'Panel lateral ancho', desc: 'Se abre desde la derecha ocupando el 60% del ancho, con las secciones en una columna.', ventaja: 'No pierdes el contexto del listado mientras registras.' },
    { id: 'modalUnico', name: 'Modal amplio de una sola vista', desc: 'Una ventana sin columna de pasos, con secciones que se pueden plegar.', ventaja: 'Rápido para usuarios frecuentes: pliegas lo que ya completaste.' },
    { id: 'asistentePagina', name: 'Asistente en página completa', desc: 'Los mismos cuatro pasos del asistente, ocupando toda la página.', ventaja: 'Más espacio para cada paso, sin ventanas superpuestas.' },
  ];

  const catName = (c) => (CATALOGO.find((x) => x.code === c) || {}).name || c;
  const numeroOf = (id) => 'PM-' + String(id + 1180).padStart(6, '0');

  function mkPerm(id, tipo, code, sede, division, programa, periodo, codes, obs, user, fecha) {
    const sol = (tipo === 'Alumno' ? ALUMNOS : EMPRESAS).find((x) => x.code === code);
    return {
      id, numero: numeroOf(id), tipo, solCode: code, solName: sol.name, sede, division, programa, periodo, obs,
      permisos: codes.map((c) => ({ code: c, name: catName(c), user })),
      creadoPor: user + ' (' + fecha + ')', actPor: user + ' (' + fecha + ')', fecha,
    };
  }

  const PERMISOS = [
    mkPerm(7, 'Alumno', 'U20231045', 'Lima Norte', 'Carrera profesional', 'Desarrollo de Sistemas de Información', '2027-I', ['PM01', 'PM02'], 'Regulariza deuda hasta el 20/12.', 'ARCELA ANDREA', '09/12/2026'),
    mkPerm(6, 'Empresa', '20512345671', 'Lima Centro', 'Cursos y programas', 'Gestión de proyectos', '2027-I', ['PM08'], 'Convenio corporativo 2027 para 18 colaboradores.', 'MOTA LUERA JIMY', '05/12/2026'),
    mkPerm(5, 'Alumno', 'U20220871', 'Lima Centro', 'Carrera profesional', 'Administración de Empresas', '2026-II', ['PM03', 'PM04', 'PM05'], '', 'MOTA LUERA JIMY', '28/08/2026'),
    mkPerm(4, 'Alumno', 'U20240312', 'Independencia', 'Carrera profesional', 'Contabilidad', '2026-II', ['PM07'], 'Retorno tras reserva de matrícula.', 'ARCELA ANDREA', '20/08/2026'),
    mkPerm(3, 'Empresa', '20601234889', 'Arequipa', 'Formación continua', 'Diplomado en Finanzas', '2026-II', ['PM08', 'PM01'], '', 'ARCELA ANDREA', '14/08/2026'),
    mkPerm(2, 'Alumno', 'U20210598', 'San Juan de Lurigancho', 'Carrera profesional', 'Marketing', '2026-II', ['PM06'], 'Cursa dos asignaturas en otra sede.', 'MOTA LUERA JIMY', '10/08/2026'),
  ];

  App.data.permisos = {
    SEDES_M, DIVISIONES, PERIODOS_M, ALUMNOS, EMPRESAS, CATALOGO, VARIANTS, PERMISOS, NEXT_ID: 8,
    catName, numeroOf,
  };
})();
