/**
 * Seguimiento de retiros por aula: aulas, matriculados y alumnos retirados simulados.
 * `matriculados` es el total que se matriculó en el aula e incluye a los retirados.
 * En Angular: RetirosAulaService (GET /consultas/retiros-aula?periodo=&division=&…, GET /consultas/retiros-aula/:id/retirados).
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  App.data = App.data || {};

  /** Fechas ISO (aaaa-mm-dd) de inicio de clases. */
  const PERIODOS = [
    { id: '2026-II', ini: '2026-08-17' },
    { id: '2026-I', ini: '2026-03-16' },
    { id: '2025-II', ini: '2025-08-18' },
  ];

  const DIVISIONES = [
    {
      id: 'Carrera Profesional',
      productos: ['Administración de Negocios', 'Contabilidad', 'Marketing', 'Desarrollo de Sistemas de Información'],
      ciclos: ['I Semestre', 'II Semestre', 'III Semestre', 'IV Semestre', 'V Semestre', 'VI Semestre'],
    },
    {
      id: 'Cursos y Programas',
      productos: ['Excel para Negocios', 'Marketing Digital', 'Gestión Logística'],
      ciclos: ['Módulo I', 'Módulo II', 'Módulo III'],
    },
  ];

  const SEDES = ['Lima Centro', 'Independencia', 'San Juan de Lurigancho', 'Ate', 'Arequipa', 'Lima Norte', 'Callao'];

  /** [frecuencia, hora, turno] */
  const HORARIOS = [
    ['Lun a Vie', '07:00 - 10:15', 'Mañana'], ['Lun a Vie', '10:20 - 13:35', 'Mañana'], ['Lun a Vie', '18:45 - 22:00', 'Noche'],
    ['Lun a Vie', '14:30 - 17:45', 'Tarde'], ['Sáb y Dom', '08:00 - 13:00', 'Mañana'],
  ];

  const MATRICULADOS = [28, 32, 30, 34, 26, 31, 33];
  const RETIRADOS = [3, 1, 5, 2, 0, 4, 1, 2, 6, 1, 3, 0, 2, 4, 1, 3, 2, 8, 1, 0, 3, 2, 1, 4, 2, 5, 1, 3, 0, 2, 3, 1, 6, 2, 4, 1, 3, 2, 7, 1, 3, 3];

  const APELLIDOS = ['ALVARADO', 'BENITES', 'CÁRDENAS', 'DÍAZ', 'ESPINOZA', 'FLORES', 'GUTIÉRREZ', 'HUAMÁN', 'INGA', 'JIMÉNEZ', 'LEÓN', 'MAMANI', 'NÚÑEZ',
    'OCHOA', 'PAREDES', 'QUISPE', 'RAMÍREZ', 'SALAZAR', 'TORRES', 'URBINA', 'VARGAS', 'YUPANQUI', 'ZEVALLOS'];
  const NOMBRES = ['ANA LUCÍA', 'BRUNO ALONSO', 'CAMILA SOFÍA', 'DIEGO ARMANDO', 'ELENA ROSA', 'FABIÁN JESÚS', 'GABRIELA INÉS', 'HÉCTOR LUIS', 'KAREN MILAGROS',
    'JORGE ANDRÉS', 'LUZ MARINA', 'MARTÍN EDUARDO', 'NICOLE ANDREA', 'PEDRO PABLO', 'VALERIA JAZMÍN', 'SEBASTIÁN JOEL', 'XIMENA PAOLA'];
  const MOTIVOS = ['Motivos económicos', 'Cruce con horario laboral', 'Motivos de salud', 'Cambio de residencia', 'Motivos económicos', 'Rendimiento académico', 'Motivos personales'];

  const sumarDias = (iso, dias) => new Date(Date.parse(iso) + dias * 864e5).toISOString().slice(0, 10);

  let n = 0;
  /** Retirados de un aula, del más reciente al más antiguo. */
  function retirados(total, inicio) {
    return Array.from({ length: total }, () => {
      const i = n++;
      const ap = APELLIDOS[(i * 5) % 23] + ' ' + APELLIDOS[(i * 7 + 4 + Math.floor(i / 23)) % 23];
      return { codigo: String(1048310 + i * 29), nombre: ap + ', ' + NOMBRES[(i * 3) % 17], fecha: sumarDias(inicio, 7 + (i * 37) % 99), motivo: MOTIVOS[(i * 3) % 7] };
    }).sort((a, b) => b.fecha.localeCompare(a.fecha));
  }

  /** [periodo, índice de división, cantidad de aulas, desfase de los patrones] */
  const LOTES = [
    ['2026-I', 0, 42, 0], ['2026-II', 0, 38, 3], ['2025-II', 0, 35, 9],
    ['2026-I', 1, 14, 5], ['2026-II', 1, 12, 16], ['2025-II', 1, 14, 24],
  ];
  const ROMANOS = ['I', 'II', 'III'];

  const AULAS = [];
  LOTES.forEach(([periodo, d, cantidad, k]) => {
    const div = DIVISIONES[d];
    const inicio = PERIODOS.find((p) => p.id === periodo).ini;
    const grupo = {};
    for (let i = 0; i < cantidad; i++) {
      const c = Math.floor(i / div.productos.length) % div.ciclos.length;
      grupo[c] = (grupo[c] || 0) + 1;
      const h = HORARIOS[(i + Math.floor(i / 5)) % HORARIOS.length];
      AULAS.push({
        id: periodo + '-' + d + '-' + i,
        periodo: periodo, division: div.id, producto: div.productos[i % div.productos.length], ciclo: div.ciclos[c],
        sede: SEDES[Math.floor((i * SEDES.length) / cantidad)],
        seccion: (d ? 'M' + ROMANOS[c] : c + 1) + '.' + String(grupo[c]).padStart(2, '0') + '.' + periodo,
        aula: 'Aula ' + ((i % 4 + 1) * 100 + i % 6 + 1),
        frecuencia: h[0], hora: h[1], turno: h[2],
        // El ajuste de las aulas 1 a 4 cuadra el total de 2026-I en 1,280 matriculados.
        matriculados: MATRICULADOS[(i + k) % 7] - (i > 0 && i < 5 ? 1 : 0) - d * 6,
        retirados: retirados(RETIRADOS[(i + k) % RETIRADOS.length], inicio),
      });
    }
  });

  App.data.retirosAula = { PERIODOS, DIVISIONES, AULAS };
})();
