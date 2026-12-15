/**
 * Barra de íconos de módulos (Propuesta 2). En Angular: <app-rail>.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;

  function tip(text) {
    return (
      '<span class="rail__tip" role="tooltip"><span class="rail__tip-arrow" aria-hidden="true"></span>' +
      '<span class="rail__tip-text">' + esc(text) + '</span></span>'
    );
  }

  function render(s) {
    if (s.navMode !== 'p2') return '';
    const tabs = App.nav.tabs().map((t, i) => {
      const label = t === 'Dashboard' ? 'Inicio' : t;
      return (
        '<button type="button" class="' + App.cx('rail__btn', s.tab === t && 'is-on') + '" aria-label="' + esc(label) + '"' +
        ' data-click="nav.tab:' + t + '" data-enter="rail.tip:' + i + '" data-leave="rail.tipOff" data-focus="rail.tip:' + i + '" data-blur="rail.tipOff">' +
        '<span class="rail__btn-ic">' + App.icon(App.nav.RAIL_ICON[t], 21, { sw: 1.7 }) + '</span>' +
        (s.railTip === String(i) ? tip(label) : '') +
        '</button>'
      );
    }).join('');
    return (
      '<nav class="rail" aria-label="Módulos" data-key="rail">' +
      '<button type="button" class="rail__menu" title="Menú" aria-label="Mostrar u ocultar menú" data-click="nav.toggleSidebar">' + App.icon('menu', 20) + '</button>' +
      '<div class="rail__spacer"></div>' + tabs + '<div class="rail__fill"></div>' +
      '</nav>'
    );
  }

  App.actions.register({
    'rail.tip': (ctx) => App.ctx.store.set({ railTip: ctx.arg }),
    'rail.tipOff': () => App.ctx.store.set({ railTip: null }),
  });

  App.rail = { render };
})();
