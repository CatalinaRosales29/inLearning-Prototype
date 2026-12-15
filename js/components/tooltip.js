/**
 * Tooltip global (data-pc-name="tooltip") que aparece a la derecha del elemento.
 * Se usa en el menú lateral, sobre todo cuando está colapsado.
 *
 *   data-enter="tip.show" data-focus="tip.show" data-tip="Texto"
 *   data-leave="tip.hide" data-blur="tip.hide"
 *   data-tip-if="collapsed|long" (opcional: solo si el menú está colapsado / el texto es largo)
 *
 * Estado: store.tip = { text, x, y }.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const store = () => App.ctx.store;

  function show(el, text) {
    const r = el.getBoundingClientRect();
    store().set({ tip: { text: text, x: Math.round(r.right + 6), y: Math.round(r.top + r.height / 2) } });
  }

  function hide() {
    if (store().get().tip) store().set({ tip: null });
  }

  function render(s) {
    if (!s.tip) return '';
    return (
      '<div class="g-tip" role="tooltip" data-pc-name="tooltip" data-key="g-tip" style="left:' + s.tip.x + 'px;top:' + s.tip.y + 'px">' +
      '<span class="g-tip__arrow" data-pc-section="arrow"></span>' +
      '<span class="g-tip__text" data-pc-section="text">' + App.esc(s.tip.text) + '</span></div>'
    );
  }

  App.actions.register({
    'tip.show': (ctx) => {
      const text = ctx.data.tip;
      const cond = ctx.data.tipIf;
      if (cond === 'collapsed' && !store().get().collapsed) return;
      if (cond === 'long' && text.length <= 22) return;
      show(ctx.el, text);
    },
    'tip.hide': hide,
  });

  App.tooltip = { show, hide, render };
})();
