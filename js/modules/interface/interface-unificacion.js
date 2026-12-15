/**
 * Interface › Actualización de Interface (Proceso de Unificación de Interface).
 * Busca un alumno, muestra su última matrícula y permite unificar varias cuotas en una sola.
 * En Angular: InterfaceUnificacionComponent (+ InterfaceService).
 *
 * Estado (store.iu):
 *   q, open, focus, err   combobox de búsqueda de alumno
 *   cod                   código del alumno cargado (null = sin alumno)
 *   nf                    texto buscado sin coincidencias ('' = no aplica)
 *
 * Estados de la vista (progressive disclosure):
 *   vacío       input vacío / sin búsqueda → solo buscador + estado vacío
 *   sin result. búsqueda sin coincidencias → buscador + mensaje «no se encontraron…»
 *   encontrado  alumno válido → ficha de última matrícula + tarjeta de cuotas + pie
 *   recs                  { código: { cuotas, creado, actualizado, unif } } copia editable por alumno
 *   sel                   { nºCuota: true } cuotas marcadas del alumno cargado
 *   tab                   'act' (Cuotas Actuales) | 'uni' (Cuota Unificada) · confirm: diálogo abierto
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const store = () => App.ctx.store;
  const IF = () => App.data.interfaz;
  const money = (n) => 'S/ ' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  /** dd/mm/aaaa → número comparable */
  const dateKey = (d) => { const [dd, mm, yy] = d.split('/'); return Number(yy + mm + dd); };
  const today = () => { const d = new Date(); return [d.getDate(), d.getMonth() + 1].map((x) => String(x).padStart(2, '0')).join('/') + '/' + d.getFullYear(); };
  const listaNum = (ns) => (ns.length > 1 ? ns.slice(0, -1).join(', ') + ' y ' + ns[ns.length - 1] : String(ns[0] || ''));

  /** Copia editable de un alumno (las cuotas cambian al unificar). */
  function record(a) {
    return { cuotas: a.cuotas.map((c) => Object.assign({}, c)), creado: Object.assign({}, a.creado), actualizado: Object.assign({}, a.actualizado), unif: null };
  }
  const selectable = (c) => !IF().NO_SELECCIONABLE.includes(c.est);
  const defaultSel = (rec) => rec.cuotas.reduce((acc, c) => { if (selectable(c)) acc[c.n] = true; return acc; }, {});

  const INITIAL = { q: '', open: false, focus: -1, err: '', cod: null, nf: '', recs: {}, sel: {}, tab: 'act', confirm: false };
  const init = () => INITIAL;
  /** Vuelve al estado vacío (conserva las copias editadas de alumnos ya consultados). */
  const vaciar = { cod: null, nf: '', err: '', sel: {}, tab: 'act', confirm: false };
  const cur = () => store().get().iu || init();
  const upd = (patch) => store().set((st) => {
    const iu = st.iu || init();
    return { iu: Object.assign({}, iu, typeof patch === 'function' ? patch(iu) : patch) };
  });

  /** Valores derivados (equivale a getters del componente). */
  function vm(iu) {
    const alumno = iu.cod ? IF().porCodigo(iu.cod) : null;
    if (!alumno) return { alumno: null };
    const rec = iu.recs[iu.cod];
    const habiles = rec.cuotas.filter(selectable);
    const marcadas = habiles.filter((c) => iu.sel[c.n]);
    const vencMin = marcadas.length ? marcadas.map((c) => c.venc).sort((a, b) => dateKey(a) - dateKey(b))[0] : '';
    return {
      alumno, rec, habiles, marcadas, vencMin,
      total: marcadas.reduce((a, c) => a + c.importe, 0),
      allOn: habiles.length > 0 && marcadas.length === habiles.length,
      canRun: !rec.unif && marcadas.length >= 2,
    };
  }

  /* --------------------------------------------------------------- */
  /* Card superior: búsqueda + última matrícula                        */
  /* --------------------------------------------------------------- */
  function buscador(iu) {
    return App.studentSearch.render({ pfx: 'iu', q: iu.q, open: iu.open, focus: iu.focus, err: iu.err, list: IF().ALUMNOS, selected: iu.cod });
  }

  const estadoBusqueda = (iu) =>
    App.studentSearch.state({ nf: iu.nf, emptyText: 'Busca un alumno por código o apellidos y nombres para visualizar su información de matrícula y cuotas.' });

  function ficha(v) {
    const a = v.alumno;
    return App.studentSearch.info('Información Última Matrícula',
      [['Alumno', a.label], ['Producto', a.producto], ['Última Currícula', a.curricula], ['Periodo', a.periodo]], 'iu-strip');
  }

  /* --------------------------------------------------------------- */
  /* Card inferior: tabs + cuotas                                      */
  /* --------------------------------------------------------------- */
  const chip = (est) => '<span class="chip chip--soft chip--' + (IF().ESTADOS[est] || 'neutral') + '">' + esc(est) + '</span>';

  function tabs(iu, v) {
    const tab = (id, label, extra) =>
      '<button type="button" role="tab" id="iu-tab-' + id + '" aria-controls="iu-panel" aria-selected="' + (iu.tab === id) + '" tabindex="' + (iu.tab === id ? 0 : -1) + '"' +
      ' class="' + App.cx('tabs__tab', iu.tab === id && 'is-on') + '" data-click="iu.tab:' + id + '" data-keydown="iu.tabKey">' + label + (extra || '') + '</button>';
    return (
      '<div class="tabs" role="tablist" aria-label="Cuotas">' +
      tab('act', 'Cuotas Actuales', '<span class="tabs__count">(' + v.rec.cuotas.length + ')</span>') +
      tab('uni', 'Cuota Unificada') +
      '</div>'
    );
  }

  const COLS = '<colgroup><col class="tbl-ck"><col style="width:18%"><col style="width:24%"><col style="width:17%"><col style="width:19%"><col></colgroup>';
  const HEAD = (first) =>
    '<thead><tr class="tbl__head tbl__head--nobt"><th class="tbl-ck">' + first + '</th>' +
    '<th>Número Cuota</th><th>Tipo de Documento</th><th>Importe</th><th>Vencimiento</th><th>Estado</th></tr></thead>';

  function cuotasActuales(iu, v) {
    const rows = v.rec.cuotas.map((c) => {
      const ok = selectable(c);
      const on = ok && !!iu.sel[c.n];
      return (
        '<tr class="tbl__row--line" data-key="iu-c-' + c.n + '">' +
        '<td class="tbl-ck">' + App.ui.ckBtn(on, {
          label: 'Seleccionar cuota ' + c.n + (ok ? '' : ' (' + c.est.toLowerCase() + ', no se puede unificar)'),
          click: 'iu.row', attrs: ' data-n="' + c.n + '"', disabled: !ok,
        }) + '</td>' +
        '<td class="tbl__cell tbl__cell--num">' + c.n + '</td>' +
        '<td class="tbl__cell">' + esc(c.doc) + '</td>' +
        '<td class="tbl__cell tbl__cell--num">' + money(c.importe) + '</td>' +
        '<td class="tbl__cell tbl__cell--num">' + esc(c.venc) + '</td>' +
        '<td class="tbl__cell">' + chip(c.est) + '</td></tr>'
      );
    }).join('');
    const master = App.ui.ckBtn(v.allOn, { label: 'Seleccionar todas las cuotas que se pueden unificar', click: 'iu.all', disabled: !v.habiles.length });
    return '<div class="tbl-box iu-tbl-box"><table class="tbl tbl--cells iu-tbl">' + COLS + HEAD(master) + '<tbody>' + rows + '</tbody></table></div>';
  }

  function cuotaUnificada(iu, v) {
    const u = v.rec.unif;
    if (!u && v.marcadas.length < 2) {
      return '<div class="empty-state">Selecciona al menos dos cuotas en «Cuotas Actuales» para ver la cuota unificada.</div>';
    }
    const row = u || {
      n: Math.max.apply(null, v.rec.cuotas.map((c) => c.n)) + 1,
      doc: 'BOLETA', importe: v.total, venc: v.vencMin, est: 'Por generar',
      origen: v.marcadas.map((c) => c.n),
    };
    const note = u
      ? 'Cuota unificada generada el ' + u.fecha + ' a partir de las cuotas ' + listaNum(u.origen) + '.'
      : 'Vista previa: las cuotas ' + listaNum(row.origen) + ' se unificarán en una sola cuota con el vencimiento más próximo.';
    return (
      '<div class="iu-note">' + App.icon('info', 16) + '<span>' + esc(note) + '</span></div>' +
      '<div class="tbl-box iu-tbl-box"><table class="tbl tbl--cells iu-tbl">' + COLS + HEAD('') + '<tbody>' +
      '<tr class="tbl__row--line" data-key="iu-u"><td class="tbl-ck"></td>' +
      '<td class="tbl__cell tbl__cell--num">' + row.n + '</td><td class="tbl__cell">' + esc(row.doc) + '</td>' +
      '<td class="tbl__cell tbl__cell--num tbl__cell--strong">' + money(row.importe) + '</td>' +
      '<td class="tbl__cell tbl__cell--num">' + esc(row.venc) + '</td><td class="tbl__cell">' + chip(row.est) + '</td></tr>' +
      '</tbody></table></div>'
    );
  }

  function footer(v) {
    const r = v.rec;
    return (
      '<div class="card-foot">' +
      '<p class="iu-audit">Creado por: ' + esc(r.creado.por) + ' (' + esc(r.creado.fecha) + ')' +
      '<span class="iu-audit__dot" aria-hidden="true">•</span>Actualizado por: ' + esc(r.actualizado.por) + ' (' + esc(r.actualizado.fecha) + ')</p>' +
      '<div class="card-foot__actions">' +
      '<button type="button" class="btn btn--secondary" data-click="iu.grabar">Grabar</button>' +
      '<button type="button" class="' + App.cx('btn btn--primary', !v.canRun && 'is-faded') + '" data-click="iu.ask"' +
      (v.canRun ? '' : ' disabled title="' + (r.unif ? 'Las cuotas de este alumno ya se unificaron' : 'Selecciona al menos dos cuotas') + '"') + '>' +
      'Ejecutar Unificación' + App.icon('arrowRight', 16) + '</button>' +
      '</div></div>'
    );
  }

  function confirmDialog(iu, v) {
    if (!iu.confirm) return '';
    return (
      '<div class="backdrop" data-key="iu-confirm"><div class="confirm" role="alertdialog" aria-modal="true" aria-labelledby="iu-cq" aria-describedby="iu-cd">' +
      '<span class="confirm__icon">' + App.icon('question', 28) + '</span>' +
      '<div class="confirm__text"><span id="iu-cq" class="confirm__title">¿Ejecutar la unificación de cuotas?</span>' +
      '<span id="iu-cd" class="confirm__desc">Las cuotas ' + listaNum(v.marcadas.map((c) => c.n)) + ' de ' + esc(v.alumno.nombre) +
      ' se unificarán en una sola cuota de ' + money(v.total) + ' con vencimiento ' + esc(v.vencMin) + '.</span></div>' +
      '<div class="confirm__actions"><button type="button" class="btn btn--secondary" data-click="iu.confirmNo">No</button>' +
      '<button type="button" class="btn btn--primary" data-click="iu.run">Sí, unificar</button></div></div></div>'
    );
  }

  function render(s) {
    const iu = s.iu || init();
    const v = vm(iu);
    return (
      '<div class="iu" data-key="interface-unificacion">' +
      App.ui.crumbs(['Interface'], 'Actualización de Interface') +
      App.ui.pageBar('Proceso de Unificación de Interface', 'Individual', [['Usuario', IF().USUARIO], ['Estado de ciclo', IF().CICLO]]) +
      '<section class="module-card iu-card" aria-labelledby="iu-search-t">' + buscador(iu) + (v.alumno ? ficha(v) : estadoBusqueda(iu)) + '</section>' +
      // La ficha, las cuotas y las acciones solo aparecen con un alumno válido.
      (v.alumno
        ? '<section class="module-card iu-card iu-card--main">' +
          '<div class="iu-body">' + tabs(iu, v) +
          '<div id="iu-panel" role="tabpanel" aria-labelledby="iu-tab-' + iu.tab + '" class="iu-panel">' +
          (iu.tab === 'act' ? cuotasActuales(iu, v) : cuotaUnificada(iu, v)) +
          '</div></div>' +
          footer(v) +
          '</section>' +
          confirmDialog(iu, v)
        : '') +
      '</div>'
    );
  }

  /* --------------------------------------------------------------- */
  /* Acciones                                                          */
  /* --------------------------------------------------------------- */
  function cargar(a) {
    upd((iu) => {
      const recs = iu.recs[a.codigo] ? iu.recs : Object.assign({}, iu.recs, { [a.codigo]: record(a) });
      return { q: a.label, open: false, focus: -1, err: '', nf: '', cod: a.codigo, recs: recs, sel: defaultSel(recs[a.codigo]), tab: 'act' };
    });
  }

  // Buscador de alumno (componente compartido): .q / .open / .close / .key / .clear / .pick / .buscar
  App.studentSearch.register('iu', {
    cur: cur,
    upd: upd,
    alumnos: () => IF().ALUMNOS,
    load: cargar,
    reset: () => vaciar,
  });

  App.actions.register({
    /* Tabs */
    'iu.tab': (ctx) => upd({ tab: ctx.arg }),
    'iu.tabKey': (ctx) => {
      if (ctx.ev.key !== 'ArrowRight' && ctx.ev.key !== 'ArrowLeft') return;
      const next = cur().tab === 'act' ? 'uni' : 'act';
      upd({ tab: next });
      requestAnimationFrame(() => { const el = document.getElementById('iu-tab-' + next); if (el) el.focus(); });
    },

    /* Selección de cuotas (las cobradas o ya unificadas no se pueden marcar) */
    'iu.all': () => cur().cod && upd((iu) => {
      const v = vm(iu);
      const on = !v.allOn;
      const sel = {};
      v.habiles.forEach((c) => { if (on) sel[c.n] = true; });
      return { sel: sel };
    }),
    'iu.row': (ctx) => cur().cod && upd((iu) => {
      const n = Number(ctx.data.n);
      const c = iu.recs[iu.cod].cuotas.find((x) => x.n === n);
      if (!c || !selectable(c)) return {};
      return { sel: Object.assign({}, iu.sel, { [n]: !iu.sel[n] }) };
    }),

    /* Pie */
    'iu.grabar': () => {
      if (!cur().cod) return;
      upd((iu) => ({ recs: Object.assign({}, iu.recs, { [iu.cod]: Object.assign({}, iu.recs[iu.cod], { actualizado: { por: IF().USUARIO, fecha: today() } }) }) }));
      App.feedback.show('success', 'Cambios grabados', 'La selección de cuotas se grabó correctamente.');
    },
    'iu.ask': () => { if (cur().cod && vm(cur()).canRun) upd({ confirm: true }); },
    'iu.confirmNo': () => upd({ confirm: false }),
    'iu.run': () => {
      const iu = cur();
      const v = vm(iu);
      if (!v.alumno || !v.canRun) return upd({ confirm: false });
      const origen = v.marcadas.map((c) => c.n);
      const fecha = today();
      const rec = v.rec;
      const unif = { n: Math.max.apply(null, rec.cuotas.map((c) => c.n)) + 1, doc: 'BOLETA', importe: v.total, venc: v.vencMin, est: 'Generado', origen: origen, fecha: fecha };
      const cuotas = rec.cuotas.map((c) => (origen.includes(c.n) ? Object.assign({}, c, { est: 'Unificado' }) : c));
      const nuevo = Object.assign({}, rec, { cuotas: cuotas, unif: unif, actualizado: { por: IF().USUARIO, fecha: fecha } });
      upd({ confirm: false, recs: Object.assign({}, iu.recs, { [iu.cod]: nuevo }), sel: {}, tab: 'uni' });
      App.feedback.show('success', 'Unificación ejecutada', 'Se unificaron ' + origen.length + ' cuotas en una sola de ' + money(v.total) + '.');
    },
  });

  App.interfaceUnif = { render };
})();
