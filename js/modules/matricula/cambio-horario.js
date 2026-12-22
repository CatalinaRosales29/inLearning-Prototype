/**
 * Matrícula › Cambio de Horario / Frecuencia: reasigna el bloque horario de los cursos de un alumno matriculado.
 *
 * Estado (store.hf):
 *   q, open, focus, err, nf   buscador de alumno (App.studentSearch)
 *   cod        código del alumno cargado (null = sin alumno)
 *   guardados  { códigoAlumno: { idCurso: idSección } } horarios ya guardados
 *   mod        { idCurso: idSección } cambios pendientes del alumno cargado
 *   panel      drawer abierto: { curso: idCurso | null, sel: idSección } (curso null = sección completa)
 *
 * El bloque de un curso se identifica por la sección que lo dicta.
 * Con cambios pendientes el buscador queda bloqueado hasta guardar o descartar.
 * En Angular: CambioHorarioComponent + <app-horario-drawer>.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const store = () => App.ctx.store;
  const ALUMNOS = () => App.data.cambioHorario.ALUMNOS;

  const INICIAL = { q: '', open: false, focus: -1, err: '', nf: '', cod: null, guardados: {}, mod: {}, panel: null };
  const vaciar = { cod: null, mod: {}, panel: null };
  const cur = () => store().get().hf || INICIAL;
  const upd = (patch) => store().set({ hf: Object.assign({}, cur(), patch) });

  /* --------------------------------------------------------------- */
  /* Valores derivados (getters del componente)                        */
  /* --------------------------------------------------------------- */
  function vm(hf) {
    const alumno = hf.cod ? ALUMNOS().find((a) => a.codigo === hf.cod) : null;
    if (!alumno) return { alumno: null, cambios: 0 };
    const guardado = hf.guardados[hf.cod] || {};
    const cursos = alumno.programa.cursos.map((c) => {
      const bloque = (sec) => c.bloques.find((b) => b.sec === sec);
      const base = bloque(guardado[c.id] || alumno.seccion);
      const nuevo = hf.mod[c.id] ? bloque(hf.mod[c.id]) : null;
      return { id: c.id, nombre: c.nombre, cond: alumno.especiales[c.id] || 'Regular', bloques: c.bloques, base: base, nuevo: nuevo, actual: nuevo || base };
    });
    // Sección del alumno: la de la mayoría de sus cursos guardados.
    const n = {};
    cursos.forEach((c) => { n[c.base.sec] = (n[c.base.sec] || 0) + 1; });
    const seccion = alumno.programa.secciones.reduce((a, b) => ((n[b.id] || 0) > (n[a.id] || 0) ? b : a));
    return { alumno: alumno, cursos: cursos, seccion: seccion, cambios: Object.keys(hf.mod).length };
  }

  const cruzan = (a, b) => a.dias.some((d) => b.dias.includes(d)) && a.ini < b.fin && b.ini < a.fin;

  /** Opciones del drawer: { id, titulo, turno, detalle, vac, nota (motivo de bloqueo), actual, bloqueado }. */
  function opciones(v, panel) {
    if (panel.curso) {
      const c = v.cursos.find((x) => x.id === panel.curso);
      return c.bloques.map((b) => {
        const actual = b === c.base;
        const cruce = v.cursos.find((x) => x !== c && cruzan(x.actual, b));
        const lleno = !actual && !b.vac;
        return {
          id: b.sec, titulo: frecuencia(b), turno: b.turno, detalle: b.sec + ' · ' + b.aula + ' · ' + b.docente, vac: b.vac, actual: actual,
          bloqueado: !!cruce || lleno, nota: cruce ? 'Se cruza con ' + cruce.nombre : '',
        };
      });
    }
    return v.alumno.programa.secciones.map((s) => {
      const bloques = v.cursos.map((c) => ({ c: c, b: c.bloques.find((b) => b.sec === s.id) }));
      const actual = bloques.every((x) => x.b === x.c.base);
      const lleno = bloques.find((x) => x.b !== x.c.base && !x.b.vac);
      const horas = bloques.map((x) => x.b);
      return {
        id: s.id, titulo: s.id, turno: s.turno, actual: actual, bloqueado: !!lleno,
        detalle: v.cursos.length + ' cursos · entre ' + horas.map((b) => b.ini).sort()[0] + ' y ' + horas.map((b) => b.fin).sort().pop() + ' · ' + horas[0].aula,
        vac: Math.min.apply(null, horas.map((b) => b.vac)), nota: lleno ? 'Sin vacantes en ' + lleno.c.nombre : '',
      };
    });
  }

  /** Sección con la que ya cuenta la selección del drawer (para saber si hay algo que aplicar). */
  const enUso = (v, curso) => {
    if (curso) return v.cursos.find((c) => c.id === curso).actual.sec;
    const s = v.cursos[0].actual.sec;
    return v.cursos.every((c) => c.actual.sec === s) ? s : '';
  };

  /* --------------------------------------------------------------- */
  /* Piezas                                                            */
  /* --------------------------------------------------------------- */
  const frecuencia = (b) => b.dias.join(' y ') + ' · ' + b.ini + ' - ' + b.fin;
  const lugar = (b) => b.aula + ' · ' + b.docente;
  const chip = (tono, t) => '<span class="chip chip--soft chip--' + tono + '">' + esc(t) + '</span>';

  function resumen(v) {
    const a = v.alumno;
    return (
      '<section class="module-card hf-card hf-ctx" data-key="hf-ctx" aria-labelledby="hf-nombre">' +
      '<div class="hf-ctx__top"><div class="hf-ctx__id"><span class="hf-ctx__avatar" aria-hidden="true">' + App.format.initials(a.nombre) + '</span>' +
      '<div class="hf-ctx__text"><h2 id="hf-nombre" class="hf-ctx__name">' + esc(a.nombre) + '</h2>' +
      '<div class="hf-ctx__meta"><span>' + a.codigo + '</span>' + a.estados.map((e) => chip(e === 'Matriculado' ? 'ok' : 'neutral', e)).join('') + '</div></div></div>' +
      '<button type="button" class="btn btn--medium btn--secondary" id="hf-btn-seccion" data-click="hf.abrir">' + App.icon('Sync', 16) + 'Cambiar turno/sección completa</button></div>' +
      '<dl class="info-strip hf-strip">' +
      [['Promoción / Carrera', a.programa.promocion], ['Sección actual', v.seccion.id + ' · ' + v.seccion.turno], ['Periodo', a.periodo],
        ['Fecha de inicio', App.format.dates(a.inicio)], ['Condición', a.condicion]]
        .map(([k, x]) => '<div class="info-strip__item"><dt>' + k + '</dt><dd>' + esc(x) + '</dd></div>').join('') +
      '</dl></section>'
    );
  }

  function horario(c) {
    const linea = (b) => '<span class="hf-sch__when">' + esc(frecuencia(b)) + '</span><span class="hf-sch__where">' + esc(lugar(b)) + '</span>';
    if (!c.nuevo) return '<div class="hf-sch">' + linea(c.base) + '</div>';
    return (
      '<div class="hf-sch"><s class="hf-sch__old" aria-label="Horario anterior: ' + esc(frecuencia(c.base)) + '">' + esc(frecuencia(c.base) + ' · ' + c.base.aula) + '</s></div>' +
      '<div class="hf-sch hf-sch--new">' + linea(c.nuevo) + '</div>'
    );
  }

  function tabla(v) {
    return (
      '<section class="module-card hf-card hf-work" data-key="hf-work" aria-labelledby="hf-cursos">' +
      '<div class="hf-work__head"><h2 id="hf-cursos" class="card-head__title">Cursos matriculados</h2><span class="hf-work__n">' + v.cursos.length + ' cursos</span></div>' +
      '<div class="tbl-box"><div class="tbl-scroll"><table class="tbl tbl--cells tbl--ancha hf-tbl"><colgroup><col class="hf-col-cod"><col><col class="hf-col-cond"><col class="hf-col-hor"><col class="hf-col-acc"></colgroup>' +
      '<thead><tr><th>Código</th><th>Curso</th><th>Condición</th><th>Horario y Frecuencia</th><th class="th-acc">Acciones</th></tr></thead><tbody>' +
      v.cursos.map((c) =>
        '<tr class="' + App.cx('tbl__row--line', c.nuevo && 'is-mod') + '" data-key="hf-' + c.id + '">' +
        '<td class="tbl__cell tbl__cell--num">' + c.id + '</td>' +
        '<td class="tbl__cell hf-curso"><span class="hf-curso__name">' + esc(c.nombre) + '</span>' + (c.nuevo ? chip('info', 'Modificado') : '') + '</td>' +
        '<td class="tbl__cell">' + chip(c.cond === 'Regular' ? 'neutral' : 'warning', c.cond) + '</td>' +
        '<td class="tbl__cell">' + horario(c) + '</td>' +
        '<td class="tbl__cell"><div class="row-actions">' + App.ui.accion('horario', { label: 'Cambiar horario', nombre: c.nombre, click: 'hf.abrir:' + c.id, attrs: ' id="hf-btn-' + c.id + '"' }) + '</div></td></tr>'
      ).join('') +
      '</tbody></table></div></div></section>'
    );
  }

  /* --------------------------------------------------------------- */
  /* Drawer                                                            */
  /* --------------------------------------------------------------- */
  function drawer(hf, v) {
    const p = hf.panel;
    if (!p) return '';
    const curso = p.curso && v.cursos.find((c) => c.id === p.curso);
    const titulo = curso ? 'Cambiar horario' : 'Cambiar turno/sección completa';
    return (
      '<div class="drawer drawer--sm" data-key="hf-drawer" data-keydown="hf.tecla"><div class="drawer__scrim" data-click="hf.cerrar"></div>' +
      '<div class="drawer__panel" id="hf-panel" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="hf-panel-t">' +
      '<div class="modal__head"><div class="hf-dr__head"><span id="hf-panel-t" class="modal__title">' + titulo + '</span>' +
      '<span class="modal__sub">' + (curso ? '<strong>' + curso.id + '</strong> · ' + esc(curso.nombre) : 'Reasigna los <strong>' + v.cursos.length + ' cursos</strong> de ' + esc(v.alumno.nombre)) + '</span></div>' +
      '<button type="button" class="close-btn" aria-label="Cerrar" data-click="hf.cerrar">' + App.icon('close', 18) + '</button></div>' +
      '<div class="hf-dr__body" role="radiogroup" aria-label="' + (curso ? 'Bloques horarios disponibles' : 'Secciones disponibles') + '">' +
      opciones(v, p).map((o) => {
        const on = p.sel === o.id;
        return (
          '<button type="button" role="radio" aria-checked="' + on + '" class="' + App.cx('hf-opt', on && 'is-on') + '" data-click="hf.elegir:' + o.id + '"' + (o.bloqueado ? ' disabled' : '') + '>' +
          App.ui.radio(on) + '<span class="hf-opt__text"><span class="hf-opt__title">' + esc(o.titulo) + '</span><span class="hf-opt__sub">' + esc(o.detalle) + '</span>' +
          '<span class="hf-opt__chips">' + chip('neutral', o.turno) +
          (o.actual ? chip('info', curso ? 'Horario actual' : 'Sección actual')
            : o.vac ? chip(o.vac <= 3 ? 'warning' : 'ok', o.vac + ' vacantes libres') : chip('ko', 'Sin vacantes')) + '</span>' +
          (o.nota ? '<span class="hf-opt__note">' + App.icon('errCircle', 14) + esc(o.nota) + '</span>' : '') +
          '</span></button>'
        );
      }).join('') +
      '</div><div class="modal__foot hf-dr__foot"><button type="button" class="btn btn--medium btn--secondary" data-click="hf.cerrar">Cancelar</button>' +
      '<button type="button" class="btn btn--medium btn--primary" data-click="hf.aplicar"' + (!p.sel || p.sel === enUso(v, p.curso) ? ' disabled' : '') + '>' + (curso ? 'Aplicar horario' : 'Aplicar a todos') + '</button></div>' +
      '</div></div>'
    );
  }

  function render() {
    const hf = cur();
    const v = vm(hf);
    return (
      '<div class="hf" data-key="cambio-horario">' +
      App.ui.crumbs(['Inicio', 'Matrícula'], 'Cambio de Horario/Frecuencia') +
      App.ui.pageHead('Cambio de Horario/Frecuencia', 'Reasigna el horario de uno o todos los cursos de un alumno matriculado.') +
      '<section class="module-card hf-search" data-key="hf-search">' +
      App.studentSearch.render({
        pfx: 'hf', title: 'Buscar alumno matriculado', q: hf.q, open: hf.open, focus: hf.focus, err: hf.err, list: ALUMNOS(), selected: hf.cod,
        placeholder: 'Código, DNI o apellidos del alumno', disabled: v.cambios > 0,
      }) +
      (v.alumno ? '' : App.studentSearch.state({ nf: hf.nf, emptyText: 'Busca un alumno matriculado para gestionar sus horarios.' })) +
      '</section>' +
      (v.alumno ? resumen(v) + tabla(v) : '') +
      (v.cambios
        ? App.ui.saveBar({
          text: '<strong>' + v.cambios + (v.cambios === 1 ? ' curso' : ' cursos') + '</strong> con horario modificado', hint: 'Guarda o descarta los cambios para buscar a otro alumno.',
          discard: ['Descartar', 'hf.descartar'], save: ['Guardar cambios', 'hf.guardar'],
        })
        : '') +
      (v.alumno ? drawer(hf, v) : '') +
      '</div>'
    );
  }

  /* --------------------------------------------------------------- */
  /* Acciones                                                          */
  /* --------------------------------------------------------------- */
  const foco = (id) => requestAnimationFrame(() => { const el = document.getElementById(id); if (el) el.focus(); });

  /** Cierra el drawer y devuelve el foco al botón que lo abrió. */
  function cerrar(patch) {
    const p = cur().panel;
    upd(Object.assign({ panel: null }, patch));
    if (p) foco('hf-btn-' + (p.curso || 'seccion'));
  }

  App.studentSearch.register('hf', {
    cur: cur,
    upd: upd,
    alumnos: ALUMNOS,
    load: (a) => upd({ q: a.label, open: false, focus: -1, err: '', nf: '', cod: a.codigo, mod: {}, panel: null }),
    reset: () => vaciar,
  });

  App.actions.register({
    'hf.abrir': (ctx) => {
      upd({ panel: { curso: ctx.arg || null, sel: enUso(vm(cur()), ctx.arg) } });
      foco('hf-panel');
    },
    'hf.cerrar': () => cerrar(),
    'hf.tecla': (ctx) => {
      if (ctx.ev.key === 'Escape') return cerrar();
      if (ctx.ev.key !== 'Tab') return;
      // El foco no sale del drawer mientras está abierto.
      const panel = document.getElementById('hf-panel');
      const f = Array.from(panel.querySelectorAll('button:not(:disabled)'));
      const a = document.activeElement;
      const fin = ctx.ev.shiftKey ? a === f[0] || a === panel : a === f[f.length - 1];
      if (!fin) return;
      ctx.ev.preventDefault();
      (ctx.ev.shiftKey ? f[f.length - 1] : f[0]).focus();
    },
    'hf.elegir': (ctx) => upd({ panel: Object.assign({}, cur().panel, { sel: ctx.arg }) }),
    'hf.aplicar': () => {
      const hf = cur();
      const { curso, sel } = hf.panel;
      const mod = Object.assign({}, hf.mod);
      // Volver al horario guardado quita el cambio pendiente.
      vm(hf).cursos.filter((c) => !curso || c.id === curso).forEach((c) => { if (c.base.sec === sel) delete mod[c.id]; else mod[c.id] = sel; });
      cerrar({ mod: mod });
    },
    'hf.descartar': () => {
      upd({ mod: {} });
      App.feedback.show('neutral', 'Cambios descartados', { icon: 'time-past' });
    },
    'hf.guardar': () => {
      const hf = cur();
      const horarios = Object.assign({}, hf.guardados[hf.cod], hf.mod);
      upd({ mod: {}, guardados: Object.assign({}, hf.guardados, { [hf.cod]: horarios }) });
      App.feedback.show('success', 'Horario actualizado correctamente');
    },
  });

  App.cambioHorario = { render };
})();
