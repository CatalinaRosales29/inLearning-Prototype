/**
 * Menús de filtro de cabecera (.chm-fpop) flotando sobre la interfaz.
 * El menú se sigue pintando dentro de su <th> (lo gestiona App.morph), pero se muestra con
 * position: fixed relativo a su embudo (.chm-fbtn.is-open): así no lo recorta el contenedor con
 * overflow de la tabla ni empuja el scroll. Si no cabe debajo, se abre hacia arriba (flip) y
 * siempre se ajusta dentro de la ventana visible (collision detection).
 * Las coordenadas van en una regla <style> propia en <head>, fuera del árbol que reescribe morph.
 * Lo usan Generación Carga Hábil, Carga Hábil Extensión y Pre Matrícula (Vista mejorada).
 * En Angular: CDK Overlay (FlexibleConnectedPositionStrategy) o Floating UI.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const GAP = 4; // separación entre embudo y menú
  const MARGEN = 8; // distancia mínima a los bordes de la ventana
  let regla = null;
  let ultimo = '';

  function hoja() {
    if (!regla) {
      regla = document.createElement('style');
      regla.id = 'float-pop-pos';
      document.head.appendChild(regla);
    }
    return regla;
  }

  /** Calcula la posición del menú abierto según su embudo y la escribe en la regla. */
  function update() {
    const pop = document.querySelector('.chm-fpop');
    const btn = pop && document.querySelector('.chm-fbtn.is-open');
    let css = '';
    if (pop && btn) {
      const b = btn.getBoundingClientRect();
      const w = pop.offsetWidth;
      const h = pop.offsetHeight;
      const vw = document.documentElement.clientWidth;
      const vh = window.innerHeight;
      // Horizontal: alineado al embudo (o a su borde derecho en los menús «--end»), dentro de la ventana.
      let left = pop.classList.contains('chm-fpop--end') ? b.right - w : b.left - MARGEN;
      left = Math.min(Math.max(MARGEN, left), vw - w - MARGEN);
      // Vertical: debajo; si no cabe, arriba; si tampoco, pegado al borde visible.
      let top = b.bottom + GAP;
      if (top + h > vh - MARGEN) {
        const arriba = b.top - GAP - h;
        top = arriba >= MARGEN ? arriba : Math.max(MARGEN, vh - h - MARGEN);
      }
      // Nunca por debajo ni por encima de la ventana visible (p. ej., si el embudo quedó fuera de vista).
      top = Math.min(Math.max(MARGEN, top), Math.max(MARGEN, vh - h - MARGEN));
      css = '.chm-fpop { top: ' + Math.round(top) + 'px; left: ' + Math.round(left) + 'px; right: auto; }';
    }
    if (css !== ultimo) {
      hoja().textContent = css;
      ultimo = css;
    }
  }

  // Cada repintado (abrir, escribir en el filtro, cambiar de pestaña) y cada scroll/resize recolocan el menú.
  // MutationObserver corre antes de pintar, así que el menú nunca se ve en una posición vieja.
  function init() {
    new MutationObserver(update).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    update();
  }
  if (document.body) init();
  else document.addEventListener('DOMContentLoaded', init);

  App.floatPop = { update };
})();
