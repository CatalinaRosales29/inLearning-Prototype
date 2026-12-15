/**
 * Matrícula › Generación de carga hábil (asistente de 4 pasos con proceso simulado).
 * Estructura: tarjeta de filtros (División · Programa · Periodo bloqueado) y tarjeta con
 * pestañas estándar (.tabs) por paso; cada paso cierra con su pie y botón «Continuar →».
 * En Angular: CargaHabilComponent (+ CargaHabilService para el proceso).
 *
 * Estado: chDiv, chStep, chMax, chCrit, chInv, chProds, chUnsel, chBy, chSearch, chQuery,
 *         chConfirm, chRun { ids, done, total }, chEst; paginación pg.chStu / pg.chRes.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const store = () => App.ctx.store;
  const num = (n) => Number(n).toLocaleString('en-US');
  const CH = () => App.data.cargaHabil;

  let timer = null;

  /** Valores derivados del estado (equivale a getters del componente). */
  function vm(s) {
    const div = s.chDiv || 'Carrera profesional';
    const D = CH().porDivision(div);
    const step = s.chStep || 1;
    const run = s.chRun;
    const running = !!(run && run.done < run.total);
    const selP = s.chProds || D.prods.map((p) => p[0]);
    const unsel = s.chUnsel || {};
    const crit = s.chCrit || 'producto';
    const pool = D.stu.filter((x) => selP.includes(x.prod));
    const q = (s.chQuery || '').trim().toLowerCase();
    const by = s.chBy || 'codigo';
    const list = q ? pool.filter((x) => (by === 'codigo' ? x.code : by === 'seccion' ? x.sec : x.name).toLowerCase().includes(q)) : pool;
    const selCount = pool.filter((x) => !unsel[x.id]).length;
    const critLabel = (CH().CRITERIOS.find((c) => c[0] === crit) || CH().CRITERIOS[0])[1];
    return {
      div, D, step, run, running, selP, unsel, crit, pool, list, by, q, selCount, critLabel,
      maxStep: s.chMax || 1,
      prog: div === 'Cursos y programas' ? 'Programas de extensión' : 'Carreras profesionales',
    };
  }

  const resetPg = (k) => ({ pg: Object.assign({}, store().get().pg, { [k]: Object.assign({}, store().get().pg[k], { page: 1 }) }) });

  /* --------------------------------------------------------------- */
  /** Pestañas estándar (línea inferior): las no alcanzadas quedan deshabilitadas; las demás muestran contador. */
  function tabs(v) {
    const counts = [null, v.selP.length, v.selCount, v.run ? v.run.total : null];
    return (
      '<div class="tabs ch-tabs" role="tablist" aria-label="Pasos del proceso">' +
      CH().PASOS.map((label, i) => {
        const n = i + 1;
        const on = n === v.step;
        const reach = on || (!v.running && n <= v.maxStep && (n < 4 || !!v.run));
        const count = reach && n > 1 && counts[i] != null ? '<span class="tabs__count">(' + num(counts[i]) + ')</span>' : '';
        return (
          '<button type="button" role="tab" id="ch-tab-' + n + '" aria-controls="ch-panel" aria-selected="' + on + '"' +
          ' class="' + App.cx('tabs__tab', on && 'is-on') + '"' + (reach ? ' data-click="ch.go:' + n + '"' : ' disabled aria-disabled="true"') + '>' +
          esc(label) + count + '</button>'
        );
      }).join('') +
      '</div>'
    );
  }

  const nextBtn = (action, disabled) =>
    '<button type="button" class="' + App.cx('btn btn--primary', disabled && 'is-faded') + '" data-click="' + action + '"' + (disabled ? ' disabled' : '') + '>Continuar' + App.icon('arrowRight', 16) + '</button>';
  const prevBtn = '<button type="button" class="btn btn--secondary" data-click="ch.prev">' + App.icon('chevLeft', 15, { sw: 2.2 }) + 'Anterior</button>';

  function step1(s, v) {
    return (
      '<div class="ch-step1"><div class="ch-bar__text"><span id="ch-crit-t" class="ch-bar__title">Seleccione la forma como se ejecutará el proceso</span>' +
      '<span class="ch-bar__sub">El criterio define qué alumnos se incluyen y cómo se calcula su carga.</span></div>' +
      '<div class="ch-crits" role="radiogroup" aria-labelledby="ch-crit-t">' +
      CH().CRITERIOS.map(([id, label, desc]) => {
        const on = v.crit === id;
        return (
          '<button type="button" role="radio" aria-checked="' + on + '" class="' + App.cx('ch-crit', on && 'is-on') + '" data-click="ch.crit:' + id + '">' +
          App.ui.radio(on) + '<span class="ch-crit__text"><span class="ch-crit__label">' + esc(label) + '</span><span class="ch-crit__desc">' + esc(desc) + '</span></span></button>'
        );
      }).join('') +
      '</div>' +
      // Opción complementaria al criterio elegido
      '<div class="ch-extra"><button type="button" role="checkbox" class="check-toggle ch-extra__ck" aria-checked="' + !!s.chInv + '" aria-describedby="ch-inv-d" data-click="ch.inv">' + App.ui.ck(!!s.chInv) + 'Solo invictos</button>' +
      '<span id="ch-inv-d" class="ch-extra__desc">Incluye únicamente a los alumnos sin cursos desaprobados.</span></div>' +
      '</div>' +
      '<div class="ch-foot"><span class="ch-foot__info">Criterio: <strong>' + esc(v.critLabel + (s.chInv ? ' · Solo invictos' : '')) + '</strong></span>' + nextBtn('ch.next', false) + '</div>'
    );
  }

  function step2(v) {
    const all = v.selP.length === v.D.prods.length;
    const dis = !v.selP.length;
    return (
      '<div class="ch-bar ch-bar--center"><div class="ch-bar__text"><span class="ch-bar__title">Productos registrados</span>' +
      '<span class="ch-bar__sub">' + esc(v.div) + ' · ' + esc(v.prog) + '</span></div>' +
      '<button type="button" class="check-toggle" data-click="ch.allProds">' + App.ui.ck(all) + 'Marcar todos</button></div>' +
      '<table class="tbl tbl--compact ch-tbl"><thead><tr class="tbl__head"><th class="ch-th-ck"></th><th style="width:110px">CÓDIGO</th><th>PRODUCTO</th><th style="width:200px">PLAN CURRICULAR</th><th class="ch-th-right" style="width:120px">ALUMNOS</th></tr></thead><tbody>' +
      v.D.prods.map((p) => {
        const on = v.selP.includes(p[0]);
        return (
          '<tr class="' + App.cx('tbl__row tbl__row--click', on && 'is-on') + '" data-click="ch.prod:' + p[0] + '">' +
          '<td class="ch-td-ck">' + App.ui.ck(on) + '</td>' +
          '<td class="tbl__cell tbl__cell--strong">' + p[0] + '</td><td class="tbl__cell">' + esc(p[1]) + '</td>' +
          '<td class="tbl__cell tbl__cell--muted">' + esc(p[3]) + '</td><td class="tbl__cell tbl__cell--num ch-td-right">' + num(p[2]) + '</td></tr>'
        );
      }).join('') +
      '</tbody></table>' +
      '<div class="ch-foot ch-foot--mt"><span class="ch-foot__info">' + v.selP.length + ' de ' + v.D.prods.length + ' productos seleccionados · ' + num(v.pool.length) + ' alumnos</span>' +
      '<div class="ch-foot__actions">' + prevBtn + nextBtn('ch.next', dis) + '</div></div>'
    );
  }

  function step3(s, v) {
    const listAll = v.list.length > 0 && v.list.every((x) => !v.unsel[x.id]);
    const paged = App.Paginator.slice(s, 'chStu', v.list, 'alumnos');
    return (
      '<div class="ch-bar ch-bar--search"><div class="ch-search">' +
      '<label class="field">Buscar por<div class="ch-search__by">' +
      App.PSelect.render({ id: 'ch-by', value: v.by, options: App.PSelect.options('codigo=Código alumno|nombre=Apellidos y nombres|seccion=Sección'), height: 40, onChange: 'ch.by' }) +
      '</div></label>' +
      '<div class="search ch-search__box"><span class="search__icon">' + App.icon('search', 17, { stroke: 'var(--color-gray-500)' }) + '</span>' +
      '<input class="search__input" value="' + esc(s.chSearch || '') + '" placeholder="Texto de búsqueda" aria-label="Texto de búsqueda" data-input="ch.searchInput" data-keydown="ch.searchKey"></div>' +
      '<button type="button" class="btn btn--secondary" data-click="ch.search">Buscar</button>' +
      (v.q ? '<button type="button" class="link-btn" data-click="ch.clearSearch">Ver todos</button>' : '') +
      '</div><button type="button" class="check-toggle check-toggle--10" data-click="ch.allStu">' + App.ui.ck(listAll) + 'Marcar todos</button></div>' +
      '<table class="tbl tbl--compact ch-tbl"><thead><tr class="tbl__head"><th class="ch-th-ck"></th><th style="width:16%">CÓD. ALUMNO</th><th>APELLIDOS Y NOMBRES</th><th style="width:26%">PRODUCTO</th><th class="ch-th-pr" style="width:15%">SECCIÓN</th></tr></thead><tbody>' +
      paged.rows.map((x) => {
        const on = !v.unsel[x.id];
        return (
          '<tr class="' + App.cx('tbl__row tbl__row--click', !on && 'is-off') + '" data-key="' + x.id + '" data-click="ch.stu" data-id="' + x.id + '">' +
          '<td class="ch-td-ck ch-td-ck--11">' + App.ui.ck(on) + '</td>' +
          '<td class="tbl__cell tbl__cell--strong">' + x.code + '</td><td class="tbl__cell">' + esc(x.name) + '</td>' +
          '<td class="tbl__cell tbl__cell--muted">' + esc(x.prodLabel) + '</td><td class="tbl__cell tbl__cell--num tbl__cell--muted ch-td-pr">' + x.sec + '</td></tr>'
        );
      }).join('') +
      '</tbody></table>' +
      (v.list.length === 0 ? '<div class="empty-state empty-state--sm">No se encontraron alumnos con esa búsqueda.</div>' : '') +
      App.Paginator.render(paged.pager) +
      '<div class="ch-foot"><span class="ch-foot__info"># Registros: ' + num(v.pool.length) + ' · ' + num(v.selCount) + ' seleccionados</span>' +
      '<div class="ch-foot__actions">' + prevBtn +
      '<button type="button" class="' + App.cx('btn btn--primary', !v.selCount && 'is-faded') + '" data-click="ch.ask"' + (v.selCount ? '' : ' disabled') + '>Finalizar</button></div></div>'
    );
  }

  function step4(s, v) {
    const run = v.run;
    const processed = run ? run.ids.slice(0, run.done).map((id) => v.D.byId[id]).filter(Boolean) : [];
    const nOk = processed.filter((x) => x.est === 'OK').length;
    const nKo = processed.length - nOk;
    const est = s.chEst || 'Todos';
    const resList = est === 'Todos' ? processed : processed.filter((x) => x.est === est);
    const paged = App.Paginator.slice(s, 'chRes', resList, 'registros');
    const pct = run && run.total ? Math.round((run.done / run.total) * 100) : 0;
    const chips = [['Todos', 'Todos'], ['OK', 'OK · ' + nOk], ['KO', 'KO · ' + nKo]]
      .map(([val, label]) => '<button type="button" class="' + App.cx('segmented__btn', est === val && 'is-on') + '" aria-pressed="' + (est === val) + '" data-click="ch.est:' + val + '">' + label + '</button>')
      .join('');
    const stats = [['Total', processed.length, ''], ['Correctos', nOk, 'ok'], ['Errados', nKo, 'ko']]
      .map(([label, n, k]) => '<div class="ch-stat"><span class="ch-stat__label">' + label + '</span><span class="' + App.cx('ch-stat__value', k && 'ch-stat__value--' + k) + '">' + num(n) + '</span></div>')
      .join('');
    return (
      '<div class="ch-run"><div class="ch-run__top"><div class="ch-run__line">' +
      '<span class="ch-run__title">' + (v.running ? 'Procesando carga hábil…' : 'Proceso finalizado') + '</span>' +
      '<span class="ch-run__meta"># Registros: ' + (run ? num(run.done) : '0') + ' de ' + (run ? num(run.total) : '0') + ' · Avance <strong>' + pct + '%</strong></span></div>' +
      '<span class="ch-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><span class="' + App.cx('ch-progress__bar', !v.running && 'is-done') + '" style="width:' + pct + '%"></span></span></div>' +
      '<div class="ch-run__row"><div class="ch-stats">' + stats + '</div><div class="segmented segmented--lg" role="group" aria-label="Filtrar por estado">' + chips + '</div></div></div>' +
      '<table class="tbl tbl--compact ch-tbl"><thead><tr class="tbl__head"><th class="ch-th-pl" style="width:24%">PRODUCTO</th><th style="width:13%">CÓDIGO</th><th style="width:25%">ALUMNO</th><th style="width:9%">ESTADO</th><th class="ch-th-pr">OBSERVACIÓN</th></tr></thead><tbody>' +
      paged.rows.map((x) =>
        '<tr class="tbl__row" data-key="r-' + x.id + '"><td class="tbl__cell tbl__cell--muted ch-td-pl">' + esc(x.prodLabel) + '</td>' +
        '<td class="tbl__cell tbl__cell--strong">' + x.code + '</td><td class="tbl__cell">' + esc(x.name) + '</td>' +
        '<td class="ch-td-chip"><span class="' + App.cx('chip chip--estado', x.est === 'OK' ? 'chip--ok' : 'chip--ko') + '">' + x.est + '</span></td>' +
        '<td class="tbl__cell ch-td-pr ch-td-ink2">' + esc(x.obs) + '</td></tr>'
      ).join('') +
      '</tbody></table>' +
      (resList.length === 0 ? '<div class="empty-state empty-state--sm">' + (processed.length ? 'No hay registros con este estado.' : 'Iniciando el proceso…') + '</div>' : '') +
      App.Paginator.render(paged.pager) +
      '<div class="ch-foot"><span class="ch-foot__info">' + (v.running ? 'El proceso continúa. No cierres esta vista.' : 'Correctos: ' + num(nOk) + ' · Errados: ' + num(nKo)) + '</span>' +
      '<button type="button" class="' + App.cx('btn btn--secondary', v.running && 'is-faded') + '" data-click="ch.restart"' + (v.running ? ' disabled' : '') + '>' + App.icon('chevLeft', 15, { sw: 2.2 }) + 'Regresar</button></div>'
    );
  }

  function confirmDialog(v) {
    if (!App.ctx.store.get().chConfirm) return '';
    return (
      '<div class="backdrop" data-key="ch-confirm"><div class="confirm" role="alertdialog" aria-modal="true" aria-labelledby="ch-q">' +
      '<span class="confirm__icon">' + App.icon('question', 28, { sw: 1.9 }) + '</span>' +
      '<div class="confirm__text"><span id="ch-q" class="confirm__title">¿Está seguro de ejecutar el proceso de la carga hábil?</span>' +
      '<span class="confirm__desc">Se procesarán ' + num(v.selCount) + ' alumnos de ' + v.selP.length + (v.selP.length === 1 ? ' producto' : ' productos') + ' con el criterio «' + esc(v.critLabel) + '». Esto puede tardar algunos minutos.</span></div>' +
      '<div class="confirm__actions"><button type="button" class="btn btn--secondary" data-click="ch.cancelRun">No</button>' +
      '<button type="button" class="btn btn--primary" data-click="ch.startRun">Sí, ejecutar</button></div></div></div>'
    );
  }

  function render(s) {
    const v = vm(s);
    const lock = App.cx('ch-lock', v.running && 'is-locked');
    const body = v.step === 1 ? step1(s, v) : v.step === 2 ? step2(v) : v.step === 3 ? step3(s, v) : step4(s, v);
    return (
      '<div data-key="carga-habil">' +
      App.ui.crumbs(['Inicio', 'Matrícula'], 'Generación carga hábil') +
      App.ui.pageHead('Generación de carga hábil', 'Genera los cursos que cada alumno puede llevar en el periodo, según el criterio elegido.') +
      // Bloque superior: contexto del proceso en una sola fila
      '<section class="module-card ch-card" aria-label="Contexto del proceso">' +
      '<div class="ch-filters">' +
      '<label class="field">División<div class="' + lock + '">' +
      App.PSelect.render({ id: 'ch-div', value: v.div, options: App.PSelect.options('Carrera profesional=Carrera profesional|Cursos y programas=Cursos y programas'), height: 44, onChange: 'ch.div' }) +
      '</div></label>' +
      '<label class="field">Programa<div class="' + lock + '">' +
      App.PSelect.render({ id: 'ch-prog', value: v.prog, options: App.PSelect.options(v.prog + '=' + v.prog), height: 44, onChange: 'ch.noop' }) +
      '</div></label>' +
      '<div class="field"><span id="ch-per-l">Periodo</span><div class="ch-period" role="textbox" aria-readonly="true" aria-labelledby="ch-per-l" title="El periodo se define automáticamente">' +
      '<span class="ch-period__value">2026-II</span><span class="ch-period__auto">Automático</span>' + App.icon('lock', 16, { stroke: 'var(--color-gray-500)' }) + '</div></div>' +
      '</div></section>' +
      // Bloque inferior: pestañas por paso + contenido + pie
      '<section class="module-card module-card--clip ch-card ch-card--main">' +
      '<div class="ch-tabsbar">' + tabs(v) + '</div>' +
      '<div id="ch-panel" role="tabpanel" aria-labelledby="ch-tab-' + v.step + '">' + body + '</div>' +
      '</section>' + confirmDialog(v) + '</div>'
    );
  }

  /* --------------------------------------------------------------- */
  function startRun() {
    const s = store().get();
    const v = vm(s);
    const ids = v.pool.filter((x) => !v.unsel[x.id]).map((x) => x.id);
    clearInterval(timer);
    store().set(Object.assign({ chConfirm: false, chStep: 4, chMax: 4, chRun: { ids: ids, done: 0, total: ids.length }, chEst: 'Todos' }, resetPg('chRes')));
    const inc = Math.max(1, Math.ceil(ids.length / 60));
    timer = setInterval(() => {
      const r = store().get().chRun;
      if (!r) return clearInterval(timer);
      const done = Math.min(r.total, r.done + inc);
      store().set({ chRun: Object.assign({}, r, { done: done }) });
      if (done >= r.total) {
        clearInterval(timer);
        App.feedback.show('success', 'Proceso de carga hábil finalizado', 'El registro ha sido grabado satisfactoriamente.');
      }
    }, 80);
  }

  App.actions.register({
    'ch.noop': () => {},
    'ch.div': (ctx) => {
      const s = store().get();
      store().set({ chDiv: ctx.value, chProds: null, chUnsel: {}, chQuery: '', chSearch: '', chMax: Math.min(s.chMax || 1, 2) });
    },
    'ch.go': (ctx) => {
      const v = vm(store().get());
      const n = Number(ctx.arg);
      if (v.running) return;
      if (n <= v.maxStep && (n < 4 || v.run)) store().set({ chStep: n });
    },
    'ch.next': () => {
      const v = vm(store().get());
      if (v.step === 2 && !v.selP.length) return;
      const n = Math.min(3, v.step + 1);
      store().set({ chStep: n, chMax: Math.max(v.maxStep, n) });
    },
    'ch.prev': () => store().set({ chStep: Math.max(1, (store().get().chStep || 1) - 1) }),
    'ch.inv': () => store().set({ chInv: !store().get().chInv }),
    'ch.crit': (ctx) => store().set({ chCrit: ctx.arg }),
    'ch.prod': (ctx) => {
      const v = vm(store().get());
      const on = v.selP.includes(ctx.arg);
      store().set({ chProds: on ? v.selP.filter((c) => c !== ctx.arg) : v.selP.concat(ctx.arg), chUnsel: {} });
    },
    'ch.allProds': () => {
      const v = vm(store().get());
      const all = v.selP.length === v.D.prods.length;
      store().set({ chProds: all ? [] : v.D.prods.map((p) => p[0]), chUnsel: {} });
    },
    'ch.by': (ctx) => store().set({ chBy: ctx.value }),
    'ch.searchInput': (ctx) => store().set({ chSearch: ctx.value }),
    'ch.searchKey': (ctx) => {
      if (ctx.ev.key === 'Enter') store().set(Object.assign({ chQuery: store().get().chSearch || '' }, resetPg('chStu')));
    },
    'ch.search': () => store().set(Object.assign({ chQuery: store().get().chSearch || '' }, resetPg('chStu'))),
    'ch.clearSearch': () => store().set(Object.assign({ chQuery: '', chSearch: '' }, resetPg('chStu'))),
    'ch.stu': (ctx) => {
      const id = ctx.data.id;
      const u = Object.assign({}, store().get().chUnsel || {});
      u[id] = !u[id];
      store().set({ chUnsel: u });
    },
    'ch.allStu': () => {
      const v = vm(store().get());
      const listAll = v.list.length > 0 && v.list.every((x) => !v.unsel[x.id]);
      const u = Object.assign({}, v.unsel);
      v.list.forEach((x) => { u[x.id] = listAll; });
      store().set({ chUnsel: u });
    },
    'ch.ask': () => {
      if (vm(store().get()).selCount) store().set({ chConfirm: true });
    },
    'ch.cancelRun': () => store().set({ chConfirm: false }),
    'ch.startRun': startRun,
    'ch.est': (ctx) => store().set(Object.assign({ chEst: ctx.arg }, resetPg('chRes'))),
    'ch.restart': () => {
      if (vm(store().get()).running) return;
      store().set({ chStep: 1, chMax: 1, chRun: null, chUnsel: {}, chQuery: '', chSearch: '' });
    },
  });

  App.cargaHabil = { render };
})();
