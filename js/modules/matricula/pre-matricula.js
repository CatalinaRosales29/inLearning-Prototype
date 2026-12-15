/**
 * Matrícula › Matrícula Batch › Pre - Matrícula Masiva.
 * Filtros de búsqueda → promoción de origen con sus secciones → destino por sección → ejecución.
 * En Angular: PreMatriculaComponent (+ PreMatriculaService).
 *
 * Estado (store.pm):
 *   f      filtros aplicados al formulario { div, prog, per, prod, sem }
 *   q      texto del combobox de Periodo · open / focus: panel de sugerencias
 *   perErr mensaje de error del periodo
 *   res    resultado de la última búsqueda (App.data.preMatricula.buscar)
 *   rows   { idSección: { sel, promo, sec, n } } valores editables de cada fila
 *   tab    'secs' | 'res' · confirm: diálogo abierto · run: filas ejecutadas
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const store = () => App.ctx.store;
  const PM = () => App.data.preMatricula;
  const num = (n) => Number(n).toLocaleString('en-US');

  let initial = null;
  function init() {
    if (!initial) {
      const f = Object.assign({}, PM().FILTROS_INICIALES);
      const res = PM().buscar(f);
      initial = { f: f, q: f.per, open: false, focus: -1, perErr: '', res: res, rows: res.filas, tab: 'secs', confirm: false, run: null };
    }
    return initial;
  }
  const cur = () => store().get().pm || init();
  const upd = (patch) => store().set((st) => ({ pm: Object.assign({}, st.pm || init(), typeof patch === 'function' ? patch(st.pm || init()) : patch) }));

  /** Alumnos válidos: entero de 1 a 999. */
  const valid = (n) => /^\d{1,3}$/.test(String(n)) && Number(n) >= 1;

  /** Valores derivados (equivale a getters del componente). */
  function vm(pm) {
    const secs = pm.res.secciones;
    const sel = secs.filter((x) => pm.rows[x.id].sel);
    const invalid = sel.filter((x) => !valid(pm.rows[x.id].n));
    const total = sel.reduce((a, x) => a + (valid(pm.rows[x.id].n) ? Number(pm.rows[x.id].n) : 0), 0);
    const q = (pm.q || '').trim().toUpperCase();
    const perList = PM().PERIODOS.filter((p) => !q || p.includes(q));
    return {
      secs, sel, invalid, total,
      allOn: secs.length > 0 && sel.length === secs.length,
      canRun: sel.length > 0 && invalid.length === 0,
      perList,
      prods: PM().PRODUCTOS[pm.f.div] || [],
      progs: PM().PROGRAMAS[pm.f.div] || [],
    };
  }

  /* --------------------------------------------------------------- */
  /* Encabezado                                                        */
  /* --------------------------------------------------------------- */
  function header() {
    return (
      App.ui.crumbs(['Matrícula', 'Matrícula Batch'], 'Pre - Matrícula Masiva') +
      App.ui.pageBar('Pre - Matrícula Masiva', 'Masivo', [['Usuario', PM().USUARIO], ['Estado de ciclo', PM().CICLO]])
    );
  }

  /* --------------------------------------------------------------- */
  /* Filtros de búsqueda                                               */
  /* --------------------------------------------------------------- */
  function periodo(pm, v) {
    const open = pm.open;
    const items = v.perList.map((p, i) =>
      '<li role="option" id="pm-per-opt-' + i + '" aria-selected="' + (p === pm.f.per) + '" class="' +
      App.cx('ps__opt', p === pm.f.per && 'is-sel', i === pm.focus && 'is-focus') + '" data-mousedown="pm.perPick" data-value="' + p + '">' + p + '</li>'
    ).join('');
    return (
      '<div class="field"><label for="pm-per">Periodo</label>' +
      '<div class="combo" data-key="pm-combo">' +
      '<div class="search"><span class="search__icon">' + App.icon('search', 16, { stroke: 'var(--zg-muted)' }) + '</span>' +
      '<input id="pm-per" class="' + App.cx('search__input search__input--44 combo__input', pm.perErr && 'is-error') + '" role="combobox" autocomplete="off"' +
      ' aria-autocomplete="list" aria-controls="pm-per-list" aria-expanded="' + open + '"' +
      (open && pm.focus >= 0 ? ' aria-activedescendant="pm-per-opt-' + pm.focus + '"' : '') +
      ' value="' + esc(pm.q) + '" placeholder="Buscar periodo" data-input="pm.perQ" data-focus="pm.perOpen" data-blur="pm.perClose" data-keydown="pm.perKey"></div>' +
      (open
        ? '<div class="combo__panel"><ul class="ps__list" id="pm-per-list" role="listbox" aria-label="Periodos">' +
          (items || '<li class="ps__empty">Sin coincidencias</li>') + '</ul></div>'
        : '') +
      '</div>' +
      (pm.perErr ? '<span class="field-error">' + esc(pm.perErr) + '</span>' : '') +
      '</div>'
    );
  }

  function filtros(pm, v) {
    const sel = (label, id, value, opts, action) =>
      '<label class="field">' + label + App.PSelect.render({ id: id, value: value, options: opts, height: 44, onChange: action, ariaLabel: label }) + '</label>';
    return (
      '<section class="module-card pm-card" aria-labelledby="pm-filtros-t">' +
      App.ui.cardHead('filter', 'Filtros de búsqueda', { id: 'pm-filtros-t' }) +
      '<div class="pm-filters">' +
      sel('División', 'pm-div', pm.f.div, App.PSelect.options('', PM().DIVISIONES), 'pm.div') +
      sel('Programa', 'pm-prog', pm.f.prog, App.PSelect.options('', v.progs), 'pm.f:prog') +
      periodo(pm, v) +
      sel('Producto', 'pm-prod', pm.f.prod, v.prods.map((p) => ({ value: p[0], label: p[1] })), 'pm.f:prod') +
      sel('Semestre', 'pm-sem', pm.f.sem, PM().SEMESTRES.map((x) => ({ value: x, label: x + ' Semestre' })), 'pm.f:sem') +
      '<button type="button" class="btn btn--primary btn--lg pm-filters__btn" data-click="pm.buscar">' + App.icon('search', 16) + 'Buscar</button>' +
      '</div></section>'
    );
  }

  /* --------------------------------------------------------------- */
  /* Tabs + tabla                                                      */
  /* --------------------------------------------------------------- */
  function tabs(pm, v) {
    const tab = (id, label, extra) =>
      '<button type="button" role="tab" id="pm-tab-' + id + '" aria-controls="pm-panel" aria-selected="' + (pm.tab === id) + '" tabindex="' + (pm.tab === id ? 0 : -1) + '"' +
      ' class="' + App.cx('tabs__tab', pm.tab === id && 'is-on') + '" data-click="pm.tab:' + id + '" data-keydown="pm.tabKey">' + label + (extra || '') + '</button>';
    return (
      '<div class="tabs" role="tablist" aria-label="Pre - Matrícula">' +
      tab('secs', 'Promociones y Secciones', '<span class="tabs__count">(' + v.secs.length + ')</span>') +
      tab('res', 'Resultados', pm.run ? '<span class="tabs__count">(' + pm.run.length + ')</span>' : '') +
      '</div>'
    );
  }

  function origen(pm) {
    return (
      '<div class="pm-origin">' + App.icon('info', 16) +
      '<span>Promoción origen: ' + esc(pm.res.origen) + '<span class="pm-origin__dot" aria-hidden="true">•</span>' + esc(pm.res.semestre) + '</span></div>'
    );
  }

  function tablaSecciones(pm, v) {
    const promos = pm.res.promos;
    const secOpts = App.PSelect.options('', pm.res.seccionesDestino);
    const rows = v.secs.map((x) => {
      const r = pm.rows[x.id];
      const bad = r.sel && !valid(r.n);
      return (
        '<tr class="' + App.cx('tbl__row--line', !r.sel && 'is-off') + '" data-key="pm-' + x.id + '">' +
        '<td class="tbl-ck">' + App.ui.ckBtn(r.sel, { label: 'Seleccionar sección ' + x.sec, click: 'pm.row', attrs: ' data-id="' + x.id + '"' }) + '</td>' +
        '<td class="tbl__cell tbl__cell--num">' + esc(x.sec) + '</td>' +
        '<td class="tbl__cell">' + esc(x.frec) + '</td>' +
        '<td class="tbl__cell tbl__cell--num">' + esc(x.hor) + '</td>' +
        '<td class="tbl__cell">' + esc(x.turno) + '</td>' +
        '<td class="tbl__cell tbl__cell--num">' + num(x.mat) + '</td>' +
        '<td class="tbl__cell tbl__cell--num">' + num(x.neto) + '</td>' +
        '<td class="pm-dest pm-dest--first">' + App.PSelect.render({ id: 'pm-promo-' + x.id, value: r.promo, options: promos, height: 36, onChange: 'pm.cell:promo:' + x.id, disabled: !r.sel, ariaLabel: 'Promoción destino de ' + x.sec }) + '</td>' +
        '<td class="pm-dest">' + App.PSelect.render({ id: 'pm-sec-' + x.id, value: r.sec, options: secOpts, height: 36, onChange: 'pm.cell:sec:' + x.id, disabled: !r.sel, ariaLabel: 'Sección destino de ' + x.sec }) + '</td>' +
        '<td class="pm-dest pm-dest--last"><input type="number" min="1" max="999" step="1" inputmode="numeric" class="' + App.cx('input pm-num', bad && 'is-error') + '"' +
        ' value="' + esc(r.n) + '" aria-label="Alumnos a matricular en ' + esc(x.sec) + '"' + (bad ? ' aria-invalid="true"' : '') + (r.sel ? '' : ' disabled') +
        ' data-input="pm.cell:n:' + x.id + '"></td>' +
        '</tr>'
      );
    }).join('');
    return (
      '<div class="tbl-box"><table class="tbl tbl--cells tbl--ancha pm-tbl">' +
      '<colgroup><col class="pm-col-ck"><col class="pm-col-sec"><col class="pm-col-frec"><col class="pm-col-hor"><col class="pm-col-turno"><col class="pm-col-mat"><col class="pm-col-neto"><col><col class="pm-col-secd"><col class="pm-col-n"></colgroup>' +
      '<thead><tr class="tbl__head tbl__head--nobt">' +
      '<th class="tbl-ck">' + App.ui.ckBtn(v.allOn, { label: 'Seleccionar todas las secciones', click: 'pm.all' }) + '</th>' +
      '<th>Sección anterior</th><th>Frecuencia</th><th>Horario</th><th>Turno</th><th>Matriculados</th><th>Neto</th>' +
      '<th class="pm-dest pm-dest--first">Promoción destino</th><th class="pm-dest">Sección destino</th><th class="pm-dest pm-dest--last">Alumnos a matricular</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
      (v.invalid.length ? '<p class="field-error pm-tbl-error" role="alert">Ingresa entre 1 y 999 alumnos en cada sección seleccionada.</p>' : '')
    );
  }

  function tablaResultados(pm) {
    if (!pm.run) return '<div class="empty-state">Aún no se ejecutó la pre-matrícula. Selecciona las secciones y pulsa «Ejecutar Pre-Matrícula».</div>';
    return (
      '<div class="tbl-box"><table class="tbl tbl--cells pm-tbl pm-tbl--res"><colgroup><col style="width:18%"><col style="width:36%"><col style="width:16%"><col style="width:12%"><col style="width:18%"></colgroup>' +
      '<thead><tr class="tbl__head tbl__head--nobt"><th>Sección anterior</th><th>Promoción destino</th><th>Sección destino</th><th>Alumnos</th><th>Estado</th></tr></thead><tbody>' +
      pm.run.map((r) =>
        '<tr class="tbl__row--line" data-key="pm-r-' + r.id + '"><td class="tbl__cell tbl__cell--num">' + esc(r.origen) + '</td>' +
        '<td class="tbl__cell" title="' + esc(r.promo) + '">' + esc(r.promo) + '</td>' +
        '<td class="tbl__cell tbl__cell--num">' + esc(r.sec) + '</td>' +
        '<td class="tbl__cell tbl__cell--num">' + num(r.n) + '</td>' +
        '<td class="tbl__cell"><span class="chip chip--estado chip--ok">Pre-matriculado</span></td></tr>'
      ).join('') +
      '</tbody></table></div>'
    );
  }

  function footer(pm, v) {
    if (pm.tab !== 'secs') return '';
    return (
      '<div class="card-foot">' +
      '<span class="pm-summary" aria-live="polite">' + App.icon('check-circle', 16) +
      v.sel.length + (v.sel.length === 1 ? ' sección seleccionada' : ' secciones seleccionadas') +
      '<span class="pm-summary__dot" aria-hidden="true">•</span>' + num(v.total) + ' alumnos totales</span>' +
      '<div class="card-foot__actions">' +
      '<button type="button" class="btn btn--secondary" data-click="pm.cancel">Cancelar</button>' +
      '<button type="button" class="' + App.cx('btn btn--primary', !v.canRun && 'is-faded') + '" data-click="pm.ask"' + (v.canRun ? '' : ' disabled') + '>Ejecutar Pre-Matrícula' + App.icon('arrowRight', 16) + '</button>' +
      '</div></div>'
    );
  }

  function confirmDialog(pm, v) {
    if (!pm.confirm) return '';
    return (
      '<div class="backdrop" data-key="pm-confirm"><div class="confirm" role="alertdialog" aria-modal="true" aria-labelledby="pm-q" aria-describedby="pm-q-d">' +
      '<span class="confirm__icon">' + App.icon('question', 28) + '</span>' +
      '<div class="confirm__text"><span id="pm-q" class="confirm__title">¿Ejecutar la pre-matrícula masiva?</span>' +
      '<span id="pm-q-d" class="confirm__desc">Se pre-matricularán ' + num(v.total) + ' alumnos en ' + v.sel.length + (v.sel.length === 1 ? ' sección' : ' secciones') + ' del periodo ' + esc(pm.res.filtros.per) + '.</span></div>' +
      '<div class="confirm__actions"><button type="button" class="btn btn--secondary" data-click="pm.confirmNo">No</button>' +
      '<button type="button" class="btn btn--primary" data-click="pm.run">Sí, ejecutar</button></div></div></div>'
    );
  }

  function render(s) {
    const pm = s.pm || init();
    const v = vm(pm);
    return (
      '<div class="pm" data-key="pre-matricula">' +
      header() +
      filtros(pm, v) +
      '<section class="module-card pm-card pm-card--main">' +
      '<div class="pm-card__body">' + tabs(pm, v) +
      '<div id="pm-panel" role="tabpanel" aria-labelledby="pm-tab-' + pm.tab + '" class="pm-panel">' +
      (pm.tab === 'secs' ? origen(pm) + tablaSecciones(pm, v) : tablaResultados(pm)) +
      '</div></div>' +
      footer(pm, v) +
      '</section>' +
      confirmDialog(pm, v) +
      '</div>'
    );
  }

  /* --------------------------------------------------------------- */
  /* Acciones                                                          */
  /* --------------------------------------------------------------- */
  function pickPeriodo(p) {
    upd((pm) => ({ q: p, f: Object.assign({}, pm.f, { per: p }), open: false, focus: -1, perErr: '' }));
  }

  App.actions.register({
    'pm.div': (ctx) => {
      const div = ctx.value;
      upd((pm) => ({
        f: Object.assign({}, pm.f, { div: div, prog: (PM().PROGRAMAS[div] || [''])[0], prod: ((PM().PRODUCTOS[div] || [])[0] || [''])[0] }),
      }));
    },
    'pm.f': (ctx) => upd((pm) => ({ f: Object.assign({}, pm.f, { [ctx.arg]: ctx.value }) })),

    /* Combobox de Periodo */
    'pm.perQ': (ctx) => upd({ q: ctx.value, open: true, focus: -1, perErr: '' }),
    'pm.perOpen': () => upd({ open: true }),
    'pm.perClose': () =>
      upd((pm) => {
        const q = (pm.q || '').trim().toUpperCase();
        const ok = PM().PERIODOS.includes(q);
        return ok ? { open: false, focus: -1, q: q, f: Object.assign({}, pm.f, { per: q }) } : { open: false, focus: -1 };
      }),
    'pm.perPick': (ctx) => {
      ctx.ev.preventDefault(); // evita que el input pierda el foco antes de elegir
      pickPeriodo(ctx.data.value);
    },
    'pm.perKey': (ctx) => {
      const pm = cur();
      const list = vm(pm).perList;
      const k = ctx.ev.key;
      if (k === 'ArrowDown' || k === 'ArrowUp') {
        ctx.ev.preventDefault();
        if (!list.length) return;
        const d = k === 'ArrowDown' ? 1 : -1;
        upd({ open: true, focus: pm.open ? (pm.focus + d + list.length) % list.length : 0 });
      } else if (k === 'Enter') {
        ctx.ev.preventDefault();
        if (pm.open && pm.focus >= 0 && list[pm.focus]) pickPeriodo(list[pm.focus]);
        else if (list.length === 1) pickPeriodo(list[0]);
        else App.actions.run('pm.buscar');
      } else if (k === 'Escape' && pm.open) {
        ctx.ev.preventDefault();
        upd({ open: false, focus: -1 });
      }
    },

    'pm.buscar': () => {
      const pm = cur();
      const q = (pm.q || '').trim().toUpperCase();
      if (!PM().PERIODOS.includes(q)) {
        upd({ perErr: 'Selecciona un periodo de la lista.', open: false });
        return;
      }
      const f = Object.assign({}, pm.f, { per: q });
      const res = PM().buscar(f);
      upd({ f: f, q: q, perErr: '', open: false, res: res, rows: res.filas, tab: 'secs', run: null });
    },

    /* Tabs (clic y flechas izquierda/derecha) */
    'pm.tab': (ctx) => upd({ tab: ctx.arg }),
    'pm.tabKey': (ctx) => {
      if (ctx.ev.key !== 'ArrowRight' && ctx.ev.key !== 'ArrowLeft') return;
      const next = cur().tab === 'secs' ? 'res' : 'secs';
      upd({ tab: next });
      requestAnimationFrame(() => {
        const el = document.getElementById('pm-tab-' + next);
        if (el) el.focus();
      });
    },

    /* Tabla */
    'pm.all': () =>
      upd((pm) => {
        const on = !vm(pm).allOn;
        const rows = {};
        Object.keys(pm.rows).forEach((id) => (rows[id] = Object.assign({}, pm.rows[id], { sel: on })));
        return { rows: rows };
      }),
    'pm.row': (ctx) =>
      upd((pm) => ({ rows: Object.assign({}, pm.rows, { [ctx.data.id]: Object.assign({}, pm.rows[ctx.data.id], { sel: !pm.rows[ctx.data.id].sel }) }) })),
    'pm.cell': (ctx) => {
      const i = ctx.arg.indexOf(':');
      const key = ctx.arg.slice(0, i);
      const id = ctx.arg.slice(i + 1);
      upd((pm) => ({ rows: Object.assign({}, pm.rows, { [id]: Object.assign({}, pm.rows[id], { [key]: ctx.value }) }) }));
    },

    /* Pie */
    'pm.cancel': () => upd((pm) => ({ rows: pm.res.filas })),
    'pm.ask': () => {
      if (vm(cur()).canRun) upd({ confirm: true });
    },
    'pm.confirmNo': () => upd({ confirm: false }),
    'pm.run': () => {
      const pm = cur();
      const v = vm(pm);
      if (!v.canRun) return upd({ confirm: false });
      const labelOf = (val) => (pm.res.promos.find((p) => p.value === val) || { label: val }).label;
      const run = v.sel.map((x) => ({ id: x.id, origen: x.sec, promo: labelOf(pm.rows[x.id].promo), sec: pm.rows[x.id].sec, n: Number(pm.rows[x.id].n) }));
      upd({ confirm: false, run: run, tab: 'res' });
      App.feedback.show('success', 'Pre-matrícula ejecutada', 'Se pre-matricularon ' + num(v.total) + ' alumnos en ' + v.sel.length + (v.sel.length === 1 ? ' sección.' : ' secciones.'));
    },
  });

  App.preMatricula = { render };
})();
