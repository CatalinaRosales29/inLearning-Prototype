/**
 * Opacidad de la capa oscura del fondo de la pantalla de bienvenida (seleccion-institucion.html).
 * Valor 0–100 (%): 100 conserva el velo original del diseño; 0 deja la foto sin oscurecer.
 * Se guarda en localStorage; la pantalla de bienvenida lo aplica al cargar y, si está abierta en otra
 * pestaña o en el marco superior, cambia en tiempo real (evento storage) sin recargar.
 *
 *   App.seleccionVelo.inicial()   -> número 0–100
 *   App.seleccionVelo.selector(s) -> tarjeta de Configuración con el control deslizante y la vista previa
 *
 * En Angular: PreferenciasService.seleccionVelo + <app-seleccion-velo-selector>.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;

  App.KEYS.seleccionVelo = 'inlearning.ui.seleccionVelo';
  const POR_DEFECTO = 100;

  const valido = (v) => {
    const n = Math.round(Number(v));
    return v === null || v === undefined || v === '' || !isFinite(n) ? POR_DEFECTO : Math.min(100, Math.max(0, n));
  };
  const inicial = () => valido(App.storage.get(App.KEYS.seleccionVelo));
  const actual = (s) => (s.seleccionVelo === undefined ? inicial() : valido(s.seleccionVelo));

  function selector(s) {
    const v = actual(s);
    return (
      '<div class="cfg-card cfg-card--split vm-card"><div class="cfg-card__head"><div class="cfg-card__text">' +
      '<label class="cfg-card__label" for="sv-range">Opacidad de la capa oscura de bienvenida</label>' +
      '<span class="cfg-card__desc">Ajusta qué tan oscuro se ve el fondo de la pantalla «Selecciona una institución». Si está abierta en otra pestaña, cambia en tiempo real.</span>' +
      '</div></div>' +
      '<div class="sv-body">' +
      '<div class="sv-preview" aria-hidden="true"><div class="sv-preview__shade" style="opacity:' + v / 100 + '"></div>' +
      '<span class="sv-preview__text">Selecciona una institución</span></div>' +
      '<div class="sv-ctrl"><div class="sv-row"><span class="sv-end">Sin capa</span>' +
      '<input id="sv-range" class="sv-range" type="range" min="0" max="100" step="1" value="' + v + '"' +
      ' style="--sv-pct:' + v + '%" aria-valuetext="' + v + ' por ciento" data-input="seleccionVelo.set">' +
      '<span class="sv-end">Original</span></div>' +
      '<div class="sv-foot"><output class="sv-value" for="sv-range">' + esc(String(v)) + '%</output>' +
      '<button type="button" class="cfg-try" data-click="seleccionVelo.reset"' + (v === POR_DEFECTO ? ' disabled aria-disabled="true"' : '') + '>Restablecer</button></div></div>' +
      '</div></div>'
    );
  }

  function guardar(v) {
    const store = App.ctx.store;
    if (actual(store.get()) === v) return;
    App.storage.set(App.KEYS.seleccionVelo, String(v));
    store.set({ seleccionVelo: v });
  }

  App.actions.register({
    'seleccionVelo.set': (ctx) => guardar(valido(ctx.value)),
    'seleccionVelo.reset': () => {
      guardar(POR_DEFECTO);
      App.feedback.show('success', 'Capa oscura restablecida al diseño original');
    },
  });

  App.seleccionVelo = { POR_DEFECTO, inicial, selector };
})();
