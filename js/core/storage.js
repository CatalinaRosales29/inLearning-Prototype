/**
 * Preferencias persistidas en localStorage (claves definidas en el handoff).
 * En Angular: un PreferencesService.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});

  App.KEYS = {
    flat: 'zegel.ui.flat',
    sombras: 'zegel.ui.sombras',
    navMode: 'zegel.ui.navMode',
    formVariant: 'zegel.permisos.formVariant',
  };

  App.storage = {
    get: function (key) {
      try {
        return window.localStorage.getItem(key);
      } catch (e) {
        return null;
      }
    },
    set: function (key, value) {
      try {
        window.localStorage.setItem(key, value);
      } catch (e) {
        /* almacenamiento no disponible: se ignora */
      }
    },
    remove: function (key) {
      try {
        window.localStorage.removeItem(key);
      } catch (e) {
        /* almacenamiento no disponible: se ignora */
      }
    },
  };
})();
