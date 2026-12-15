/**
 * Módulos de la barra principal que no forman parte del prototipo (p. ej. Descuentos).
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});

  function render(s) {
    return App.ui.placeholder(
      App.ui.crumbs(['Inicio'], s.tab, { textSep: true }),
      s.tab,
      'El módulo ' + s.tab + ' no forma parte de este prototipo.',
      'Ir a Programación',
      'pendiente.goPromos'
    );
  }

  App.actions.register({
    'pendiente.goPromos': () => App.ctx.store.set({ view: 'promos', tab: 'Programación' }),
  });

  App.moduloPendiente = { render };
})();
