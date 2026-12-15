/**
 * Opciones simuladas del menú que no forman parte del prototipo (Descuentos, Beneficios y Reportes).
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});

  function render(s) {
    const id = s.tab === 'Descuentos' ? App.nav.descItem(s) : s.view;
    const sub = App.nav.descSubOf(id) || App.nav.progSubOf(id);
    const label = sub.items.find((i) => i[0] === id)[1];
    return App.ui.placeholder(
      App.ui.crumbs(['Inicio', sub.label], label),
      label,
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
