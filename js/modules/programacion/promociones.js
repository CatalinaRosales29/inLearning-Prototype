/**
 * Programación › Promociones: filtros, búsqueda, tabla paginada y acciones por fila
 * (ver secciones, ver horario, duplicar, editar).
 * En Angular: PromocionesComponent + PromocionesService.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const store = () => App.ctx.store;
  const P = () => App.data.programacion;

  function filtered(s) {
    const D = P();
    const q = s.search.trim().toLowerCase();
    return s.promos.filter((p) =>
      (s.fPeriodo === 'Todos' || p.periodo === s.fPeriodo) &&
      (s.fProducto === 'Todos' || p.producto === s.fProducto) &&
      (s.fEstado === 'Todos' || p.estado === s.fEstado) &&
      (!q || [D.codeOf(p), p.sede, p.periodo, p.curr, (D.PRODUCTOS.find((x) => x.code === p.producto) || {}).name].join(' ').toLowerCase().includes(q))
    );
  }

  function row(p) {
    const D = P();
    const badge = D.BADGE[p.estado] || D.BADGE['Cerrada'];
    return (
      '<tr class="tbl__row tbl__row--hover" data-key="promo-' + p.id + '">' +
      '<td class="promo-cell"><button type="button" class="promo-link" title="Ver secciones" data-click="promo.secs:' + p.id + '">' +
      '<span class="promo-link__code">' + esc(D.codeOf(p)) + '</span><span class="promo-link__sub">' + esc(p.curr) + '</span></button></td>' +
      '<td class="td-14">' + esc(p.periodo) + '</td>' +
      '<td class="td-ciclo">' + esc(p.ciclo) + '</td>' +
      '<td class="td-14 td-pr12">' + esc(p.sede) + '</td>' +
      '<td class="td-14">' + p.secciones + '</td>' +
      '<td class="td-pr16">' + App.programacion.occ(p.mat, p.cap, true) + '</td>' +
      '<td><span class="chip" style="background:' + badge[0] + ';color:' + badge[1] + '"><span class="chip__dot" style="background:' + badge[1] + '"></span>' + esc(p.estado) + '</span></td>' +
      '<td class="td-pr20"><div class="row-actions">' +
      '<button type="button" class="icon-btn icon-btn--blue" title="Ver horario" aria-label="Ver horario" data-click="promo.sched:' + p.id + '">' + App.icon('calendar', 17) + '</button>' +
      App.when(App.access.can('promo.crear'), '<button type="button" class="icon-btn icon-btn--blue" title="Duplicar" aria-label="Duplicar" data-click="promo.dup:' + p.id + '">' + App.icon('duplicate', 17) + '</button>') +
      '<button type="button" class="icon-btn icon-btn--blue" title="Editar" aria-label="Editar" data-click="promo.edit:' + p.id + '">' + App.icon('edit', 17) + '</button>' +
      '</div></td></tr>'
    );
  }

  const COLS = [['15%', 'PROMOCIÓN', 'th-first'], ['9%', 'PERIODO'], ['7.5%', 'CICLO'], ['17%', 'SEDE'], ['10.5%', 'SECCIONES'], ['16%', 'OCUPACIÓN'], ['11%', 'ESTADO'], ['14%', 'ACCIONES', 'th-center th-last']];

  function render(s) {
    const D = P();
    const sh = App.programacion;
    const list = filtered(s);
    const paged = App.Paginator.slice(s, 'promos', list, 'promociones');
    const periodos = Array.from(new Set(s.promos.map((p) => p.periodo))).sort().reverse();
    const hasFilters = s.fPeriodo !== 'Todos' || s.fProducto !== 'Todos' || s.fEstado !== 'Todos' || !!s.search;
    return (
      App.ui.crumbs(['Inicio', 'Programación'], 'Promociones') +
      App.ui.pageHead(
        'Promociones',
        'Oferta académica por periodo, producto, ciclo y sede. Desde aquí se abren las secciones y la matrícula.',
        App.when(App.access.can('promo.crear'), '<button type="button" class="btn btn--primary page-head__action" data-click="promo.new">' + App.icon('plus', 16) + 'Nueva promoción</button>')
      ) +
      '<div class="filters">' +
      sh.filterField('Periodo', 'filters__w200', { id: 'f-periodo', value: s.fPeriodo, options: App.PSelect.options('Todos=Todos', periodos), onChange: 'promo.set:fPeriodo' }, true) +
      sh.filterField('Producto', 'filters__w200', { id: 'f-producto', value: s.fProducto, options: App.PSelect.options('Todos=Todos', D.PRODUCTOS, 'code', 'name'), onChange: 'promo.set:fProducto' }, true) +
      sh.filterField('Estado', 'filters__w200', { id: 'f-estado', value: s.fEstado, options: App.PSelect.options('Todos=Todos', D.ESTADOS), onChange: 'promo.set:fEstado' }, true) +
      (hasFilters ? '<button type="button" class="link-btn filters__clear" data-click="promo.clear">Limpiar filtros</button>' : '') +
      '</div>' +
      '<div class="module-card module-card--hidden prog-card"><div class="prog-toolbar">' +
      '<div class="search prog-search"><span class="search__icon">' + App.icon('search', 17, { stroke: 'var(--color-gray-500)' }) + '</span>' +
      '<input class="search__input search__input--38" value="' + esc(s.search) + '" placeholder="Buscar promoción, sede..." aria-label="Buscar promociones" data-input="promo.set:search"></div>' +
      '<span class="prog-count">' + list.length + ' de ' + s.promos.length + ' promociones</span></div>' +
      '<table class="tbl tbl--ancha"><thead><tr class="tbl__head">' +
      COLS.map((c) => '<th class="' + (c[2] || '') + '" style="width:' + c[0] + '">' + c[1] + '</th>').join('') +
      '</tr></thead><tbody>' + paged.rows.map(row).join('') + '</tbody></table>' +
      (list.length ? '' : '<div class="empty-state">No se encontraron promociones con los filtros aplicados.</div>') +
      App.Paginator.render(paged.pager) +
      '</div>'
    );
  }

  /** Duplica en el siguiente ciclo libre, como borrador, justo debajo del original. */
  function duplicate(id) {
    const D = P();
    const s = store().get();
    const p = s.promos.find((x) => x.id === id);
    if (!p) return;
    const idx = D.CICLOS.indexOf(p.ciclo);
    const copy = Object.assign({}, p, { mat: 0, estado: 'Borrador' });
    for (let k = 1; k <= D.CICLOS.length; k++) {
      copy.ciclo = D.CICLOS[(idx + k) % D.CICLOS.length];
      if (!s.promos.some((q) => D.codeOf(q) === D.codeOf(copy))) break;
    }
    const newId = s.nextId;
    const promos = s.promos.slice();
    promos.splice(promos.findIndex((q) => q.id === id) + 1, 0, Object.assign({}, copy, { id: newId }));
    store().set({ promos: promos, nextId: newId + 1 });
    App.feedback.show('success', 'Promoción duplicada', 'Se creó ' + D.codeOf(copy) + ' como borrador.');
  }

  App.actions.register({
    'promo.set': (ctx) => store().set({ [ctx.arg]: ctx.value }),
    'promo.clear': () => store().set({ fPeriodo: 'Todos', fProducto: 'Todos', fEstado: 'Todos', search: '' }),
    'promo.secs': (ctx) => store().set({ view: 'secs', secPromo: String(ctx.arg), tab: 'Programación' }),
    'promo.sched': (ctx) => store().set({ view: 'hors', horPromo: Number(ctx.arg), tab: 'Programación' }),
    'promo.dup': (ctx) => duplicate(Number(ctx.arg)),
  });

  App.promociones = { render };
})();
