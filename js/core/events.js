/**
 * Delegación de eventos declarativa.
 *
 * Las plantillas declaran la acción con atributos de datos, p. ej.:
 *   <button data-click="permisos.eliminar" data-id="3">          (click)
 *   <input  data-input="permisos.buscar">                          (input)
 *   <div    data-enter="dash.ingresosHover" data-leave="...">      (mouseenter / mouseleave)
 *   <div    data-keydown="..." data-focus="..." data-blur="...">   (teclado / foco)
 *   <div    data-mousedown="...">                                  (mousedown)
 *   <path   data-move="...">                                       (mousemove)
 *
 * Cada módulo registra sus acciones con App.actions.register({ 'nombre': fn }).
 * Una acción puede llevar un argumento fijo: data-click="pg.go:perm"  -> ctx.arg = 'perm'.
 * El handler recibe ctx = { el, ev, data (dataset), value, arg }.
 *
 * En Angular cada atributo equivale a un (click)="metodo()" del componente.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const registry = {};

  function run(spec, ctx) {
    if (!spec) return;
    const i = spec.indexOf(':');
    const name = i < 0 ? spec : spec.slice(0, i);
    const arg = i < 0 ? undefined : spec.slice(i + 1);
    const fn = registry[name];
    if (!fn) {
      console.warn('[App] Acción no registrada:', name);
      return;
    }
    if (App.access && !App.access.guard(name)) return;
    fn(Object.assign({ arg: arg }, ctx || {}));
  }

  App.actions = {
    register: (map) => Object.assign(registry, map),
    run: run,
  };

  function ctxOf(el, ev) {
    return { el: el, ev: ev, data: el.dataset, value: 'value' in el ? el.value : undefined };
  }

  /** Eventos que burbujean: se busca el ancestro más cercano con el atributo. */
  function bindClosest(type, attr, opts) {
    document.addEventListener(
      type,
      (ev) => {
        const target = ev.target;
        if (!target || !target.closest) return;
        const el = target.closest('[' + attr + ']');
        if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
        run(el.getAttribute(attr), ctxOf(el, ev));
      },
      opts || false
    );
  }

  /** mouseenter / mouseleave delegados (no burbujean de forma nativa). */
  function bindHover(type, attr) {
    document.addEventListener(type, (ev) => {
      let el = ev.target;
      const related = ev.relatedTarget;
      while (el && el.nodeType === 1) {
        if (el.hasAttribute(attr) && !(related && el.contains(related))) {
          run(el.getAttribute(attr), ctxOf(el, ev));
        }
        el = el.parentNode;
      }
    });
  }

  App.events = {
    init: function () {
      if (App.events._ready) return;
      App.events._ready = true;
      bindClosest('click', 'data-click');
      bindClosest('input', 'data-input');
      bindClosest('change', 'data-change');
      bindClosest('keydown', 'data-keydown');
      bindClosest('mousedown', 'data-mousedown');
      bindClosest('mousemove', 'data-move');
      bindClosest('submit', 'data-submit');
      bindClosest('focusin', 'data-focus');
      bindClosest('focusout', 'data-blur');
      bindHover('mouseover', 'data-enter');
      bindHover('mouseout', 'data-leave');
    },
  };
})();
