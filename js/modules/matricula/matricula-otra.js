/**
 * Matrícula › opciones del menú que no forman parte del prototipo (según el diseño).
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});

  function render(s) {
    const sub = App.nav.subOf(s.matItem);
    const label = ((sub ? sub.items : App.data.matItems).find((m) => m[0] === s.matItem) || [])[1] || '';
    return App.ui.placeholder(
      App.ui.crumbs(sub ? ['Matrícula', sub.label] : ['Inicio', 'Matrícula'], label),
      label,
      'Esta opción no forma parte de este prototipo.',
      'Ir a Registro de Permisos de Matrícula',
      'permForm.goList'
    );
  }

  App.matriculaOtra = { render };
})();
