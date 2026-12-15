/**
 * Paginator (equivale a Paginator.dc.html / p-paginator).
 *
 *   App.Paginator.render({ key: 'perm', total, page, size, unit: 'registros' })
 *
 * La paginación de cada tabla vive en store.pg[key] = { page, size }.
 * App.Paginator.slice(state, key, rows, unit) devuelve { rows, pager } listo para usar.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});

  const store = () => App.ctx.store;

  function setPg(key, patch) {
    store().set((s) => ({ pg: Object.assign({}, s.pg, { [key]: Object.assign({}, s.pg[key], patch) }) }));
  }

  /** Corta la lista según la página actual. */
  function slice(state, key, arr, unit) {
    const p = state.pg[key];
    const pc = Math.max(1, Math.ceil(arr.length / p.size));
    const page = Math.min(p.page, pc);
    return {
      rows: arr.slice((page - 1) * p.size, page * p.size),
      pager: { key: key, show: arr.length > 0, total: arr.length, page: page, size: p.size, unit: unit },
    };
  }

  function render(p) {
    if (!p.show) return '';
    const total = Math.max(0, Number(p.total) || 0);
    const size = Number(p.size) || 10;
    const pageCount = Math.max(1, Math.ceil(total / size));
    const page = Math.min(Math.max(1, Number(p.page) || 1), pageCount);
    const from = total ? (page - 1) * size + 1 : 0;
    const to = Math.min(page * size, total);

    // Móvil: primera, actual y última; las vecinas se alcanzan con las flechas.
    const corto = App.responsive.esMovil();
    const nums = new Set(corto ? [1, pageCount, page] : [1, pageCount, page - 1, page, page + 1]);
    if (!corto && page <= 3) [2, 3, 4].forEach((n) => nums.add(n));
    if (!corto && page >= pageCount - 2) [pageCount - 1, pageCount - 2, pageCount - 3].forEach((n) => nums.add(n));
    const list = Array.from(nums).filter((n) => n >= 1 && n <= pageCount).sort((a, b) => a - b);

    let pages = '';
    list.forEach((n, i) => {
      if (i && n - list[i - 1] > 1) pages += '<span class="pg__gap">…</span>';
      const on = n === page;
      pages +=
        '<button type="button" class="' + App.cx('pg__num', on && 'is-on') + '" aria-label="Página ' + n + '"' +
        (on ? ' aria-current="page"' : '') + ' data-click="pg.go:' + p.key + '" data-page="' + n + '">' + n + '</button>';
    });

    const unit = p.unit || 'registros';
    const info = total ? 'Mostrando ' + from + '-' + to + ' de ' + total + ' ' + unit : 'Mostrando 0 de 0 ' + unit;

    return (
      '<nav class="pg" aria-label="Paginación" data-pc-name="paginator">' +
      '<span class="pg__info">' + App.esc(info) + '</span>' +
      '<div class="pg__right">' +
      '<div class="pg__size"><span>Registros por página</span><div class="pg__size-select">' +
      App.PSelect.render({ id: 'pg-size-' + p.key, value: String(size), options: App.PSelect.options('10=10|25=25|50=50'), height: 36, onChange: 'pg.size:' + p.key }) +
      '</div></div>' +
      '<div class="pg__pages">' +
      '<button type="button" class="pg__nav" aria-label="Página anterior" data-click="pg.go:' + p.key + '" data-page="' + (page - 1) + '"' + (page <= 1 ? ' disabled' : '') + '>' + App.icon('chevLeft', 16) + '</button>' +
      pages +
      '<button type="button" class="pg__nav" aria-label="Página siguiente" data-click="pg.go:' + p.key + '" data-page="' + (page + 1) + '"' + (page >= pageCount ? ' disabled' : '') + '>' + App.icon('chevRight', 16, { sw: 2 }) + '</button>' +
      '</div></div></nav>'
    );
  }

  App.actions.register({
    'pg.go': (ctx) => setPg(ctx.arg, { page: Number(ctx.data.page) }),
    'pg.size': (ctx) => setPg(ctx.arg, { page: 1, size: Number(ctx.value) }),
  });

  App.Paginator = { render, slice, setPg };
})();
