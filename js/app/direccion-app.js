/**
 * Arranque del Dashboard de dirección (dashboard-direccion.html): requiere sesión y se abre desde
 * el botón superior de la malla de institutos. En Angular: ruta /direccion.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});

  const perfil = App.access.perfil();
  if (!perfil) {
    window.location.replace('index.html');
    return;
  }
  App.access.vigilarSesion();
  App.data.session.user = { name: perfil.nombre, role: perfil.label, photo: null };

  const ls = (k) => App.storage.get(App.KEYS[k]);
  const store = App.createStore({
    ddPeriodo: App.data.direccion.periodos[0], ddInst: 'todos', ddTabla: false, ddRun: 0, ddAlertas: false, ddMenu: false,
    psOpen: null, tip: null,
    flat: ls('flat') !== '0', sombras: ls('sombras') !== '0', colores: App.coloresGraficos.inicial(),
  });
  App.ctx = { store: store, instName: 'inLearning', instShort: 'inLearning' };

  const root = document.getElementById('app');
  function view(s) {
    return (
      '<div class="zg-app dd-app" data-key="app" data-theme="inlearning" data-flat="' + (s.flat ? '1' : '0') + '" data-sombras="' + (s.sombras ? '1' : '0') + '" data-colores="' + s.colores + '">' +
      App.direccion.render(s) + App.tooltip.render(s) + '</div>'
    );
  }
  function paint(s) {
    App.morph(root, view(s));
    App.PSelect.afterRender();
  }
  store.subscribe(paint);
  App.events.init();
  App.PSelect.initGlobal();
  paint(store.get());

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !e.defaultPrevented && store.get().ddMenu) store.set({ ddMenu: false });
  });
})();
