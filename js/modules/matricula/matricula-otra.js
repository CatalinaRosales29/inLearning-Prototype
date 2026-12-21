/**
 * Matrícula › opciones del menú que no forman parte del prototipo (según el diseño).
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
      'Ir a Registro de Permisos de Matrícula',
      'permForm.goList'
    );
  }

  App.matriculaOtra = { render };
})();
