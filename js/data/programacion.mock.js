/**
 * Programación: promociones, secciones y horarios (mock + reglas de cálculo).
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  App.data = App.data || {};

  const PRODUCTOS = [
    { code: 'DSI', name: 'Desarrollo de Sistemas de Información' },
    { code: 'ADM', name: 'Administración de Empresas' },
    { code: 'CON', name: 'Contabilidad' },
  ];
  const SEDES = [
    { code: 'LCE', name: 'Lima Centro' },
    { code: 'IND', name: 'Independencia' },
    { code: 'SJL', name: 'San Juan de Lurigancho' },
    { code: 'ATE', name: 'Ate' },
    { code: 'AQP', name: 'Arequipa' },
    { code: 'LNO', name: 'Lima Norte' },
    { code: 'CAL', name: 'Callao' },
  ];
  const ESTADOS = ['En curso', 'Programada', 'Borrador', 'Cerrada'];
  const CICLOS = ['I', 'II', 'III', 'IV', 'V', 'VI'];
  const PERIODOS_FORM = ['2025-II', '2026-I', '2026-II', '2027-I'];
  const CURRICULOS = ['Currículo 2025 v2', 'Currículo 2025 v1', 'Currículo 2023'];
  /** Colores de estado [fondo, texto] (tokens semánticos de css/base/colors.css). */
  const BADGE = {
    'En curso': ['var(--color-success-surface)', 'var(--color-success-optional)'],
    Programada: ['var(--color-info-surface)', 'var(--color-info-optional)'],
    Borrador: ['var(--color-warning-surface)', 'var(--color-warning-text)'],
    Cerrada: ['var(--color-gray-100)', 'var(--color-gray-600)'],
  };
  const DOCENTES = ['Carla Mendoza', 'Luis Paredes', 'Rosa Quispe', 'Jorge Salazar', 'Milagros Torres', 'Diego Huamán', 'Patricia Rojas'];
  const CURSOS = {
    DSI: ['Fundamentos de programación', 'Base de datos', 'Diseño web', 'Matemática aplicada', 'Comunicación efectiva', 'Redes y conectividad'],
    ADM: ['Gestión empresarial', 'Marketing', 'Contabilidad general', 'Economía', 'Comunicación efectiva', 'Estadística'],
    CON: ['Contabilidad general', 'Tributación', 'Costos', 'Matemática financiera', 'Comunicación efectiva', 'Excel avanzado'],
  };
  const TURNOS = [['Mañana', '08:00 – 12:30'], ['Tarde', '14:00 – 18:30'], ['Noche', '19:00 – 22:30']];
  const DAYS = ['LUNES', 'MARTES', 'MIÉRCOLES', 'JUEVES', 'VIERNES', 'SÁBADO'];
  /** Colores de los chips de curso en la grilla de horarios [fondo, texto]. */
  const CHIP = [
    ['var(--color-info-surface)', 'var(--color-info-optional)'],
    ['var(--color-pink-50)', 'var(--color-pink-500)'],
    ['var(--color-success-surface)', 'var(--color-success-optional)'],
    ['var(--color-warning-surface)', 'var(--color-warning-text)'],
  ];

  const mk = (id, producto, periodo, ciclo, sedeCode, secciones, mat, cap, estado, curr) => ({
    id, producto, periodo, ciclo,
    sede: SEDES.find((s) => s.code === sedeCode).name,
    secciones, mat, cap, estado,
    curr: curr || 'Currículo 2025 v2',
  });

  const PROMOCIONES = [
    mk(1, 'DSI', '2026-II', 'I', 'LCE', 4, 148, 160, 'En curso'),
    mk(2, 'DSI', '2026-II', 'III', 'LCE', 3, 104, 120, 'En curso'),
    mk(3, 'DSI', '2026-II', 'I', 'IND', 3, 108, 120, 'En curso'),
    mk(4, 'ADM', '2026-II', 'I', 'LCE', 5, 171, 200, 'En curso'),
    mk(5, 'ADM', '2026-II', 'II', 'SJL', 2, 52, 80, 'En curso'),
    mk(6, 'CON', '2026-II', 'IV', 'LCE', 2, 61, 80, 'En curso', 'Currículo 2023'),
    mk(7, 'DSI', '2027-I', 'I', 'LCE', 4, 23, 160, 'Programada'),
    mk(8, 'ADM', '2027-I', 'I', 'IND', 3, 0, 120, 'Borrador'),
    mk(9, 'DSI', '2026-I', 'II', 'LCE', 4, 152, 160, 'Cerrada'),
    mk(10, 'CON', '2026-I', 'I', 'SJL', 2, 75, 80, 'Cerrada', 'Currículo 2023'),
    mk(11, 'DSI', '2026-II', 'I', 'LNO', 3, 96, 120, 'En curso'),
    mk(12, 'CON', '2026-II', 'II', 'CAL', 2, 58, 80, 'En curso'),
    mk(13, 'ADM', '2026-II', 'I', 'ATE', 3, 88, 120, 'En curso'),
    mk(14, 'CON', '2026-II', 'I', 'AQP', 2, 63, 80, 'En curso'),
  ];

  /** Código de promoción: DSI-2026II-LCE-I */
  function codeOf(p) {
    const sede = SEDES.find((s) => s.name === p.sede) || SEDES[0];
    return p.producto + '-' + p.periodo.replace('-', '') + '-' + sede.code + '-' + p.ciclo;
  }

  /** Color de la barra de ocupación (estados: crítico, alerta, normal). */
  const barColor = (pct) => (pct >= 95 ? 'var(--color-error-main)' : pct >= 80 ? 'var(--color-warning-main)' : 'var(--color-success-main)');

  /** Secciones derivadas de una promoción. */
  function sectionsFor(p) {
    const n = Math.max(1, p.secciones);
    const out = [];
    for (let i = 0; i < n; i++) {
      const cap = Math.round(p.cap / n);
      const mat = Math.min(cap, Math.floor(p.mat / n) + (i < p.mat % n ? 1 : 0));
      out.push({
        code: codeOf(p) + '-S' + String(i + 1).padStart(2, '0'),
        short: 'S' + String(i + 1).padStart(2, '0'),
        turnoIdx: i % 3,
        turno: TURNOS[i % 3][0],
        aula: 'A-' + (100 + ((p.id * 7 + i * 13) % 60)),
        docente: DOCENTES[(p.id + i * 3) % DOCENTES.length],
        mat, cap,
      });
    }
    return out;
  }

  App.data.programacion = {
    PRODUCTOS, SEDES, ESTADOS, CICLOS, PERIODOS_FORM, CURRICULOS, BADGE, CURSOS, TURNOS, DAYS, CHIP,
    PROMOCIONES, codeOf, barColor, sectionsFor,
  };
})();
