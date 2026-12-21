/**
 * Programación › Secciones: grupos por promoción (filtro por promoción + paginación).
 * En Angular: SeccionesComponent.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const store = () => App.ctx.store;
  const P = () => App.data.programacion;

  const COLS = [['24%', 'SECCIÓN', 'th-first'], ['15%', 'SEDE'], ['12%', 'TURNO'], ['9%', 'AULA'], ['20%', 'DOCENTE TUTOR'], ['20%', 'MATRICULADOS', 'th-last']];

  function rowsOf(s) {
    const D = P();
    const src = s.secPromo === 'Todas' ? s.promos : s.promos.filter((p) => String(p.id) === String(s.secPromo));
    const out = [];
    src.forEach((p) => D.sectionsFor(p).forEach((x) => out.push(Object.assign({}, x, { promo: D.codeOf(p), sede: p.sede }))));
    return out;
  }

  function render(s) {
    const paged = App.Paginator.slice(s, 'secs', rowsOf(s), 'secciones');
    return (
      App.ui.crumbs(['Inicio', 'Programación'], 'Secciones', { textSep: 'plain' }) +
      App.ui.pageHead('Secciones', 'Grupos abiertos por promoción, con turno, aula y docente asignado.') +
      '<div class="filters filters--end">' +
      App.programacion.filterField('Promoción', 'filters__w260', { id: 'sec-promo', value: String(s.secPromo), options: App.PSelect.options('Todas=Todas', App.programacion.promoOpts(s)), onChange: 'secs.promo' }) +
      '</div>' +
      '<div class="module-card module-card--hidden prog-card"><div class="tbl-scroll"><table class="tbl"><thead><tr class="tbl__head tbl__head--nobt">' +
      COLS.map((c) => '<th class="' + (c[2] || '') + '" style="width:' + c[0] + '">' + c[1] + '</th>').join('') +
      '</tr></thead><tbody>' +
      paged.rows.map((x) =>
        '<tr class="tbl__row" data-key="sec-' + esc(x.code) + '">' +
        '<td class="sec-cell"><span class="sec-cell__code">' + esc(x.code) + '</span><span class="sec-cell__sub">' + esc(x.promo) + '</span></td>' +
        '<td class="td-plain">' + esc(x.sede) + '</td><td class="td-plain">' + esc(x.turno) + '</td>' +
        '<td class="td-plain">' + esc(x.aula) + '</td><td class="td-plain">' + esc(x.docente) + '</td>' +
        '<td class="td-pr20">' + App.programacion.occ(x.mat, x.cap, false) + '</td></tr>'
      ).join('') +
      '</tbody></table></div>' + App.Paginator.render(paged.pager) + '</div>'
    );
  }

  App.actions.register({ 'secs.promo': (ctx) => store().set({ secPromo: ctx.value }) });

  App.secciones = { render };
})();
