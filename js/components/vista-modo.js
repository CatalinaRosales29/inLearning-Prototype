/**
 * Modo de visualización de las vistas internas del sistema.
 *   mejorada (por defecto) · Vista mejorada: mismo flujo y campos del sistema actual con interfaz renovada.
 *                            Aún sin estructura funcional: el contenido muestra un estado vacío.
 *   ux                     · Propuesta UX: el flujo interno construido en este prototipo.
 * El caparazón (menú lateral, navbar y navegación) no cambia con el modo.
 * Se guarda en localStorage y lo comparten Gestión Académica y Configuración general.
 *
 *   App.vistaModo.inicial()              -> valor guardado ('mejorada' | 'ux')
 *   App.vistaModo.esUX(s)                -> true si el flujo construido debe mostrarse
 *   App.vistaModo.selector(s)            -> tarjeta de Configuración con las dos opciones
 *   App.vistaModo.vacio(crumbsHtml, titulo, modulo) -> estado vacío del área de contenido
 *
 * En Angular: PreferenciasService.vistaModo + <app-vista-modo-selector> + <app-vista-pendiente>.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;

  App.KEYS.vistaModo = 'inlearning.ui.vistaModo';

  const MODOS = [
    { id: 'mejorada', name: 'Vista mejorada', desc: 'Mantiene el flujo y campos del sistema actual con una interfaz renovada.', badge: 'Por defecto' },
    { id: 'ux', name: 'Propuesta UX', desc: 'Optimiza el flujo de trabajo y reduce pasos para agilizar la operación.' },
  ];

  const inicial = () => (App.storage.get(App.KEYS.vistaModo) === 'ux' ? 'ux' : 'mejorada');
  const esUX = (s) => s.vistaModo === 'ux';

  function opcion(s, m) {
    const on = (s.vistaModo || 'mejorada') === m.id;
    return (
      '<button type="button" role="radio" aria-checked="' + on + '" class="' + App.cx('vm-opt', on && 'is-on') + '" data-click="vistaModo.set:' + m.id + '">' +
      App.ui.radio(on, 'vm-opt__radio') +
      '<span class="vm-opt__body"><span class="vm-opt__top"><span class="vm-opt__name">' + esc(m.name) + '</span>' +
      (m.badge ? '<span class="vm-opt__tag">' + esc(m.badge) + '</span>' : '') +
      (on ? '<span class="cfg-var__badge">En uso</span>' : '') + '</span>' +
      '<span class="vm-opt__desc">' + esc(m.desc) + '</span></span></button>'
    );
  }

  function selector(s) {
    return (
      '<div class="cfg-card cfg-card--split vm-card"><div class="cfg-card__head"><div class="cfg-card__text">' +
      '<span class="cfg-card__label" id="vm-label">Modo de visualización</span>' +
      '<span class="cfg-card__desc">Define cómo se muestran las vistas internas de los módulos. El menú lateral, la barra superior y la navegación no cambian.</span>' +
      '</div></div>' +
      '<div class="vm-opts" role="radiogroup" aria-labelledby="vm-label">' + MODOS.map((m) => opcion(s, m)).join('') + '</div></div>'
    );
  }

  function vacio(crumbsHtml, titulo, modulo) {
    return (
      crumbsHtml +
      '<h1 class="page-title page-title--spaced">' + esc(titulo) + '</h1>' +
      '<section class="module-card vm-empty" aria-labelledby="vm-empty-t">' +
      '<div class="vm-empty__art" aria-hidden="true">' +
      '<span class="vm-empty__sk vm-empty__sk--a"></span><span class="vm-empty__sk vm-empty__sk--b"></span>' +
      '<span class="vm-empty__sk vm-empty__sk--c"></span><span class="vm-empty__ic">' + App.icon('layers', 26) + '</span></div>' +
      '<span class="vm-empty__chip">Vista mejorada' + (modulo ? ' · ' + esc(modulo) : '') + '</span>' +
      '<h2 class="vm-empty__title" id="vm-empty-t">Vista pendiente de estructura funcional</h2>' +
      '<p class="vm-empty__text">Esta vista conservará el flujo y los campos del sistema actual con una interfaz renovada. ' +
      'Su estructura aún está en definición.</p>' +
      '<p class="vm-empty__hint">Para revisar el flujo optimizado, activa <strong>Propuesta UX</strong> en el <strong>Modo de visualización</strong> de Configuración, o usa el botón.</p>' +
      '<button type="button" class="btn btn--medium btn--primary" data-click="vistaModo.set:ux">Ver Propuesta UX</button>' +
      '</section>'
    );
  }

  App.actions.register({
    'vistaModo.set': (ctx) => {
      const v = ctx.arg === 'ux' ? 'ux' : 'mejorada';
      const store = App.ctx.store;
      if (store.get().vistaModo === v) return;
      App.storage.set(App.KEYS.vistaModo, v);
      store.set({ vistaModo: v });
      App.feedback.show('success', v === 'ux' ? 'Propuesta UX aplicada' : 'Vista mejorada aplicada');
    },
  });

  App.vistaModo = { MODOS, inicial, esUX, selector, vacio };
})();
