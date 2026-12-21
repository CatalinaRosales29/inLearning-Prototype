/**
 * Opciones simuladas del menú que no forman parte del prototipo (Descuentos, Beneficios y Reportes).
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});

  function render(s) {
    const r = App.nav.ruta(s);
    return App.ui.placeholder(
      App.ui.crumbs(r.path, r.label),
      r.label,
      'Esta opción no forma parte de este prototipo.',
      'Ir a Programación',
      'pendiente.goPromos'
    );
  }

  App.actions.register({
    'pendiente.goPromos': () => App.ctx.store.set({ view: 'promos', tab: 'Programación' }),
  });

  App.moduloPendiente = { render };
})();
