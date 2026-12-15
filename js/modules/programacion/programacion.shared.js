/**
 * Piezas compartidas por las pantallas de Programación.
 * En Angular: componentes presentacionales <app-occupancy-bar> y <app-filter-field>.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const P = () => App.data.programacion;

  /** Barra de ocupación «mat / cap · pct%». round: barra con esquinas (Promociones). */
  function occ(mat, cap, round) {
    const pct = cap ? Math.round((mat / cap) * 100) : 0;
    return (
      '<div class="occ"><div class="occ__track"><div class="' + App.cx('occ__bar', round && 'occ__bar--round') + '" style="width:' + Math.min(pct, 100) + '%;background:' + P().barColor(pct) + '"></div></div>' +
      '<span class="occ__text">' + mat + ' / ' + cap + ' · ' + pct + '%</span></div>'
    );
  }

  /** Campo de filtro con etiqueta y PSelect. */
  function filterField(label, widthCls, ps, ink) {
    return '<label class="' + App.cx('field', ink && 'field--ink') + '">' + esc(label) + '<div class="' + widthCls + '">' + App.PSelect.render(Object.assign({ height: 44 }, ps)) + '</div></label>';
  }

  const promoOpts = (s) => s.promos.map((p) => ({ value: String(p.id), label: P().codeOf(p) }));

  App.programacion = { occ, filterField, promoOpts };
})();
