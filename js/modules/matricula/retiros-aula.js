/**
 * Matrícula › Consultas › Alumnos Matriculados en Extensión: seguimiento de retiros y retención por aula.
 *
 * Estado (store.ra):
 *   f        filtros en edición { periodo, division, producto, ciclo, sede, desde, hasta }
 *   ap       filtros aplicados: los que usan las tarjetas, la tabla, el detalle y el reporte
 *   fechas   true con el selector de rango abierto
 *   detalle  id del aula abierta en el panel lateral
 * Paginación: pg.ra.
 *
 * El rango de fechas filtra por fecha de retiro: cambia los retirados, no los matriculados ni las aulas.
 * En Angular: RetirosAulaComponent + <app-date-range> + <app-retirados-drawer>.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const num = App.format.num;
  const store = () => App.ctx.store;
  const D = () => App.data.retirosAula;

  const FILTROS = { periodo: '2026-I', division: 'Carrera Profesional', producto: '', ciclo: '', sede: '', desde: '', hasta: '' };
  const INICIAL = { f: FILTROS, ap: FILTROS, fechas: false, detalle: null };
  const cur = () => store().get().ra || INICIAL;
  const upd = (patch) => store().set({ ra: Object.assign({}, cur(), patch) });

  /* --------------------------------------------------------------- */
  /* Valores derivados (getters del componente)                        */
  /* --------------------------------------------------------------- */
  /** Umbrales de la tasa de retiro (%). */
  const NIVELES = [
    { min: 12, tono: 'ko', label: 'Tasa alta' },
    { min: 6, tono: 'warning', label: 'En observación' },
    { min: 0, tono: 'ok', label: 'Controlada' },
  ];
  const nivel = (tasa) => NIVELES.find((x) => tasa >= x.min);
  const tasaDe = (ret, mat) => (mat ? (ret / mat) * 100 : 0);
  const pct = (t) => t.toFixed(1) + '%';

  /** Aulas según los filtros aplicados, de mayor a menor tasa de retiro. */
  function vm(ap) {
    const aulas = D().AULAS
      .filter((a) => ['periodo', 'division', 'producto', 'ciclo', 'sede'].every((k) => !ap[k] || a[k] === ap[k]))
      .map((a) => {
        const ret = a.retirados.filter((r) => (!ap.desde || r.fecha >= ap.desde) && (!ap.hasta || r.fecha <= ap.hasta));
        return Object.assign({}, a, { retirados: ret, tasa: tasaDe(ret.length, a.matriculados) });
      })
      .sort((a, b) => b.tasa - a.tasa);
    const mat = aulas.reduce((t, a) => t + a.matriculados, 0);
    const ret = aulas.reduce((t, a) => t + a.retirados.length, 0);
    return { aulas: aulas, mat: mat, ret: ret, tasa: tasaDe(ret, mat) };
  }

  const codSede = (nombre) => (App.data.programacion.SEDES.find((s) => s.name === nombre) || {}).code || '';
  const plural = (n, uno, varios) => num(n) + ' ' + (n === 1 ? uno : varios);

  /** '2026-03-16' -> '16 mar. 2026' */
  const fecha = (iso) => App.format.dates(iso.split('-').reverse().join('/'));
  function rango(f) {
    if (f.desde && f.hasta) {
      const mismoAnio = f.desde.slice(0, 4) === f.hasta.slice(0, 4);
      return (mismoAnio ? fecha(f.desde).slice(0, -5) : fecha(f.desde)) + ' – ' + fecha(f.hasta);
    }
    return f.desde ? 'Desde ' + fecha(f.desde) : f.hasta ? 'Hasta ' + fecha(f.hasta) : 'Todo el periodo';
  }

  /** Versión corta para el campo del filtro: '01/04 – 31/05'. El rango completo va en el title. */
  const rangoCorto = (f) => (f.desde && f.hasta ? [f.desde, f.hasta].map((x) => x.slice(8) + '/' + x.slice(5, 7)).join(' – ') : rango(f));

  /* --------------------------------------------------------------- */
  /* Filtros                                                           */
  /* --------------------------------------------------------------- */
  function select(f, campo, label, options) {
    const o = options.find((x) => x.value === f[campo]);
    return (
      '<div class="field ra-f" title="' + esc(o ? o.label : '') + '"><label for="ra-' + campo + '">' + label + '</label>' +
      App.PSelect.render({ id: 'ra-ps-' + campo, inputId: 'ra-' + campo, ariaLabel: label, value: f[campo], options: options, height: 40, onChange: 'ra.set:' + campo }) +
      '</div>'
    );
  }

  const rangoInvalido = (f) => !!(f.desde && f.hasta && f.desde > f.hasta);

  function fechas(ra) {
    const f = ra.f;
    const error = rangoInvalido(f);
    const input = (campo, label) =>
      '<label class="field">' + label + '<input type="date" class="' + App.cx('input', error && 'is-error') + '" value="' + f[campo] + '" data-change="ra.set:' + campo + '"' +
      (error ? ' aria-invalid="true"' : '') + '></label>';
    return (
      '<div class="field ra-f ra-date" data-keydown="ra.teclaFechas"><label for="ra-fechas">Rango de fechas</label>' +
      '<button type="button" id="ra-fechas" class="' + App.cx('ra-date__btn', ra.fechas && 'is-open') + '" title="' + esc(rango(f)) + '" aria-label="Rango de fechas: ' + esc(rango(f)) + '" aria-haspopup="dialog" aria-expanded="' + ra.fechas + '" data-click="ra.fechas">' +
      '<span class="ra-date__text">' + esc(rangoCorto(f)) + '</span>' + App.icon('calendar', 14) + '</button>' +
      (ra.fechas
        ? '<div class="popover-scrim" data-click="ra.fechas"></div>' +
          '<div class="filter-pop ra-date__pop" role="dialog" aria-label="Rango de fechas" data-key="ra-date-pop"><span class="filter-pop__title">Fecha de retiro</span>' +
          input('desde', 'Desde') + input('hasta', 'Hasta') +
          (error ? '<span class="field-error" role="alert">La fecha final no puede ser anterior a la inicial.</span>' : '') +
          '<div class="filter-pop__foot"><button type="button" class="link-btn" data-click="ra.todoPeriodo">Todo el periodo</button>' +
          '<button type="button" class="btn btn--secondary btn--small" data-click="ra.fechas">Listo</button></div></div>'
        : '') +
      '</div>'
    );
  }

  function filtros(ra) {
    const f = ra.f;
    const div = D().DIVISIONES.find((d) => d.id === f.division);
    const op = App.PSelect.options;
    return (
      '<section class="module-card ra-filtros" aria-label="Filtros" data-key="ra-filtros">' +
      select(f, 'periodo', 'Periodo Académico', op('', D().PERIODOS, 'id', 'id')) +
      select(f, 'division', 'División', op('', D().DIVISIONES, 'id', 'id')) +
      select(f, 'producto', 'Carrera / Producto', op('=Todas', div.productos)) +
      select(f, 'ciclo', 'Ciclo / Semestre', op('=Todos', div.ciclos)) +
      select(f, 'sede', 'Sede', op('=Todas', App.access.sedes)) +
      fechas(ra) +
      '<div class="ra-filtros__acc"><button type="button" class="btn btn--medium btn--primary" data-click="ra.aplicar">Aplicar filtros</button>' +
      '<button type="button" class="link-btn" data-click="ra.limpiar">Limpiar</button></div></section>'
    );
  }

  /* --------------------------------------------------------------- */
  /* Tarjetas de resumen                                               */
  /* --------------------------------------------------------------- */
  function tarjetas(v) {
    const n = nivel(v.tasa);
    const card = (icon, label, valor, unidad, badge) =>
      '<div class="ra-kpi"><span class="ra-kpi__icon" aria-hidden="true">' + App.icon(icon, 20) + '</span><div class="ra-kpi__body">' +
      '<span class="ra-kpi__label">' + label + '</span><span class="ra-kpi__line"><strong class="ra-kpi__value">' + valor + '</strong><span class="ra-kpi__unit">' + unidad + '</span></span></div>' +
      (badge || '') + '</div>';
    return (
      '<section class="ra-kpis" aria-label="Resumen" data-key="ra-kpis">' +
      card('building', 'Total aulas activas', num(v.aulas.length), v.aulas.length === 1 ? 'sección' : 'secciones') +
      card('graduation-cap', 'Total alumnos matriculados', num(v.mat), v.mat === 1 ? 'estudiante' : 'estudiantes') +
      card('chart', 'Tasa de retiros / deserción', pct(v.tasa), '• ' + plural(v.ret, 'retirado', 'retirados'),
        v.mat ? '<span class="chip chip--soft chip--' + n.tono + ' ra-kpi__badge">' + n.label + '</span>' : '') +
      '</section>'
    );
  }

  /* --------------------------------------------------------------- */
  /* Tabla                                                             */
  /* --------------------------------------------------------------- */
  const TURNO = { 'Mañana': 'manana', Tarde: 'tarde', Noche: 'noche' };
  const pillTurno = (t) => '<span class="chip chip--soft ra-turno ra-turno--' + TURNO[t] + '">' + t + '</span>';
  const horario = (a) => a.frecuencia + ' • ' + a.hora;
  /** Barra: tramo neutro = alumnos que continúan; tramo de color = retirados. */
  const barra = (a) =>
    '<div class="ra-bar ra-bar--' + nivel(a.tasa).tono + '" aria-hidden="true"><span class="ra-bar__ok"></span>' +
    (a.retirados.length ? '<span class="ra-bar__ret" style="width:' + a.tasa.toFixed(1) + '%"></span>' : '') + '</div>';

  function fila(a) {
    return (
      '<tr class="tbl__row tbl__row--hover" data-key="ra-' + a.id + '">' +
      '<td><span class="ra-sede"><strong>' + esc(codSede(a.sede)) + '</strong> - ' + esc(a.sede) + '</span></td>' +
      '<td class="ra-strong">' + esc(a.producto) + '</td>' +
      '<td><div class="ra-2l"><span class="ra-num">' + esc(a.seccion) + '</span><span class="ra-sub">' + esc(a.aula) + '</span></div></td>' +
      '<td>' + esc(a.ciclo) + '</td>' +
      '<td><div class="ra-2l"><span class="ra-num">' + esc(horario(a)) + '</span>' + pillTurno(a.turno) + '</div></td>' +
      '<td><div class="ra-est"><div class="ra-est__top">' + barra(a) + '<span class="ra-est__tasa ra-est__tasa--' + nivel(a.tasa).tono + '">' + pct(a.tasa) + '</span></div>' +
      '<span class="ra-est__text">' + plural(a.matriculados, 'matriculado', 'matriculados') + ' / <strong>' + plural(a.retirados.length, 'retirado', 'retirados') + '</strong></span></div></td>' +
      '<td><div class="row-actions">' + App.ui.accion('ver', { nombre: a.seccion + ', ' + a.producto, click: 'ra.ver:' + a.id, attrs: ' id="ra-ver-' + a.id + '"' }) + '</div></td></tr>'
    );
  }

  function tabla(s, ap, v) {
    const p = App.Paginator.slice(s, 'ra', v.aulas, 'aulas');
    const alcance = [ap.periodo, ap.division, ap.producto, ap.ciclo, ap.sede, ap.desde || ap.hasta ? 'Retiros: ' + rango(ap) : ''].filter(Boolean).join(' · ');
    return (
      '<section class="module-card ra-card" data-key="ra-card" aria-labelledby="ra-t">' +
      '<div class="ra-card__head"><div class="ra-2l"><h2 id="ra-t" class="card-head__title">Resultados por aula</h2><span class="ra-sub">' + esc(alcance) + '</span></div>' +
      '<span class="ra-sub">Mayor tasa de retiro primero</span></div>' +
      (v.aulas.length
        ? '<div class="tbl-scroll"><table class="tbl tbl--ancha ra-tbl"><colgroup><col style="width:16%"><col style="width:17%"><col style="width:11%"><col style="width:10%"><col style="width:18%"><col style="width:19%"><col style="width:9%"></colgroup>' +
          '<thead><tr class="tbl__head"><th>SEDE</th><th>CARRERA / PROGRAMA</th><th>SECCIÓN / AULA</th><th>CICLO</th><th>HORARIO Y TURNO</th><th>ESTADO DE ALUMNOS</th><th class="th-acc">ACCIONES</th></tr></thead><tbody>' +
          p.rows.map(fila).join('') + '</tbody></table></div>' + App.Paginator.render(p.pager)
        : '<div class="empty-state" role="status">No hay aulas con los filtros aplicados.</div>') +
      '</section>'
    );
  }

  /* --------------------------------------------------------------- */
  /* Panel lateral: alumnos retirados del aula                         */
  /* --------------------------------------------------------------- */
  function drawer(ra, v) {
    const a = ra.detalle && v.aulas.find((x) => x.id === ra.detalle);
    if (!a) return '';
    const dato = (k, x) => '<div class="info-strip__item"><dt>' + k + '</dt><dd>' + x + '</dd></div>';
    return (
      '<div class="drawer drawer--sm" data-key="ra-drawer" data-keydown="ra.tecla"><div class="drawer__scrim" data-click="ra.cerrar"></div>' +
      '<div class="drawer__panel" id="ra-panel" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="ra-panel-t">' +
      '<div class="modal__head"><div class="ra-2l"><span id="ra-panel-t" class="modal__title">Alumnos retirados</span>' +
      '<span class="modal__sub"><strong>' + esc(a.seccion) + '</strong> · ' + esc(a.aula + ' · ' + a.sede) + '</span></div>' +
      '<button type="button" class="close-btn" aria-label="Cerrar" data-click="ra.cerrar">' + App.icon('close', 18) + '</button></div>' +
      '<div class="ra-dr__body" tabindex="0" role="region" aria-label="Detalle del aula">' +
      '<div class="ra-dr__ctx"><span class="ra-strong">' + esc(a.producto) + '</span><span class="ra-dr__meta">' + esc(a.ciclo + ' · ' + horario(a)) + ' ' + pillTurno(a.turno) + '</span></div>' +
      '<dl class="info-strip ra-dr__strip">' + dato('Matriculados', a.matriculados) + dato('Retirados', a.retirados.length) + dato('Tasa de retiro', pct(a.tasa)) + '</dl>' +
      '<p class="ra-sub ra-dr__rango">Retiros registrados: ' + esc(rango(ra.ap).toLowerCase()) + '</p>' +
      (a.retirados.length
        ? '<ul class="ra-dr__list">' + a.retirados.map((r) =>
          '<li class="ra-al"><span class="ra-al__av" aria-hidden="true">' + App.format.initials(r.nombre, true) + '</span>' +
          '<div class="ra-al__text"><span class="ra-strong">' + esc(r.nombre) + '</span><span class="ra-sub">Código ' + r.codigo + '</span>' +
          '<span class="ra-al__motivo">' + esc(r.motivo) + '</span></div><span class="ra-sub ra-al__fecha">' + fecha(r.fecha) + '</span></li>').join('') + '</ul>'
        : '<div class="empty-state empty-state--sm">Esta aula no registra alumnos retirados.</div>') +
      '</div></div></div>'
    );
  }

  function render(s) {
    const ra = cur();
    const v = vm(ra.ap);
    return (
      '<div class="ra" data-key="retiros-aula">' +
      App.ui.crumbs(['Inicio', 'Matrícula', 'Consultas'], 'Seguimiento alumnos retirados por aulas') +
      App.ui.pageHead('Seguimiento alumnos retirados por aulas', 'Monitorea el estado de matrícula y deserción por sección, turno y sede.',
        '<button type="button" class="btn btn--medium btn--secondary page-head__action" data-click="ra.exportar"' + (v.aulas.length ? '' : ' disabled') + '>' + App.icon('download', 16) + 'Exportar reporte</button>') +
      filtros(ra) + tarjetas(v) + tabla(s, ra.ap, v) + drawer(ra, v) +
      '</div>'
    );
  }

  /* --------------------------------------------------------------- */
  /* Acciones                                                          */
  /* --------------------------------------------------------------- */
  const foco = (id) => requestAnimationFrame(() => { const el = document.getElementById(id); if (el) el.focus(); });

  function alternarFechas() {
    const abierto = cur().fechas;
    upd({ fechas: !abierto });
    if (abierto) foco('ra-fechas');
  }

  /** Cierra el panel y devuelve el foco al botón que lo abrió. */
  function cerrar() {
    const id = cur().detalle;
    upd({ detalle: null });
    foco('ra-ver-' + id);
  }

  /** Descarga en CSV (UTF-8 con BOM, se abre en Excel) todas las aulas filtradas, no solo la página visible. */
  function exportar() {
    const { ap } = cur();
    const filas = [['Código sede', 'Sede', 'División', 'Carrera / Programa', 'Sección', 'Aula', 'Ciclo', 'Frecuencia', 'Hora', 'Turno', 'Matriculados', 'Retirados', 'Tasa de retiro (%)']].concat(
      vm(ap).aulas.map((a) => [codSede(a.sede), a.sede, a.division, a.producto, a.seccion, a.aula, a.ciclo, a.frecuencia, a.hora, a.turno, a.matriculados, a.retirados.length, a.tasa.toFixed(1)]));
    const csv = filas.map((f) => f.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'retiros-por-aula-' + ap.periodo + '.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    App.feedback.show('success', 'Reporte exportado');
  }

  App.actions.register({
    'ra.set': (ctx) => {
      const antes = cur().f;
      const f = Object.assign({}, antes, { [ctx.arg]: ctx.value });
      // Lo que depende del campo cambiado vuelve a su valor general.
      if (f.division !== antes.division) Object.assign(f, { producto: '', ciclo: '' });
      if (f.periodo !== antes.periodo) Object.assign(f, { desde: '', hasta: '' });
      upd({ f: f });
    },
    'ra.fechas': alternarFechas,
    'ra.teclaFechas': (ctx) => { if (ctx.ev.key === 'Escape' && cur().fechas) alternarFechas(); },
    'ra.todoPeriodo': () => upd({ f: Object.assign({}, cur().f, { desde: '', hasta: '' }) }),
    'ra.aplicar': () => {
      const f = cur().f;
      if (rangoInvalido(f)) return upd({ fechas: true });
      upd({ ap: f, fechas: false });
      App.Paginator.setPg('ra', { page: 1 });
    },
    'ra.limpiar': () => {
      upd(INICIAL);
      App.Paginator.setPg('ra', { page: 1 });
    },
    'ra.ver': (ctx) => {
      upd({ detalle: ctx.arg });
      foco('ra-panel');
    },
    'ra.cerrar': cerrar,
    'ra.tecla': (ctx) => {
      if (ctx.ev.key === 'Escape') return cerrar();
      if (ctx.ev.key !== 'Tab') return;
      // El foco no sale del panel mientras está abierto: alterna entre «Cerrar» y el detalle.
      const f = document.querySelectorAll('#ra-panel .close-btn, #ra-panel .ra-dr__body');
      ctx.ev.preventDefault();
      f[document.activeElement === f[0] ? 1 : 0].focus();
    },
    'ra.exportar': exportar,
  });

  App.retirosAula = { render };
})();
