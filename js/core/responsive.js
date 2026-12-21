/**
 * Responsive: puntos de corte compartidos con el CSS y ayudas que el CSS no puede resolver solo.
 *
 *   compacto  ≤ 1199px  el contenido pasa a una columna; las tablas se desplazan en horizontal (.tbl-scroll)
 *   tablet    ≤ 1023px  el menú lateral pasa a panel deslizable (state.navOpen)
 *   movil     ≤  767px  distribución vertical; las tablas se leen como tarjetas
 *   estrecho  ≤  479px  ajustes finos (solo CSS)
 *
 * En Angular: BreakpointObserver (CDK) + una directiva para etiquetar las celdas.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});

  const MOVIL = window.matchMedia('(max-width: 767px)');
  const TABLET = window.matchMedia('(max-width: 1023px)');
  const COMPACTO = window.matchMedia('(max-width: 1199px)');

  const esMovil = () => MOVIL.matches;
  /** true cuando el menú lateral es un panel deslizable. */
  const menuPanel = () => TABLET.matches;

  /**
   * Estado con el que se pinta la navegación. En tablet y móvil siempre es el menú lateral único
   * (todos los módulos y opciones en un solo panel), sin tocar la preferencia guardada del usuario.
   */
  function vistaNav(s) {
    return menuPanel() ? Object.assign({}, s, { navMode: 'p3', collapsed: false, tip: null, railTip: null }) : s;
  }

  /**
   * Filas como tarjetas (.is-cards): solo en móvil. En tablet y pantallas medianas la tabla conserva sus
   * columnas dentro de .tbl-scroll y se desplaza en horizontal. El encabezado de cada columna se copia en las celdas (data-label) para que cada dato
   * conserve su nombre. Los roles mantienen la semántica de tabla.
   */
  function adaptarTablas(root) {
    root.querySelectorAll('table').forEach((tabla) => {
      const ths = Array.from(tabla.querySelectorAll('thead th'));
      if (!ths.length) return;
      const textos = ths.map((th) => th.textContent.trim());
      const clases = tabla.classList;
      if (!clases.contains('tbl--par') && MOVIL.matches) clases.add('is-cards');
      tabla.setAttribute('role', 'table');
      ths.forEach((th) => {
        th.setAttribute('role', 'columnheader');
        if (th.querySelector('button')) th.setAttribute('data-label', 'Seleccionar todo');
      });
      tabla.querySelectorAll('tr').forEach((tr) => tr.setAttribute('role', 'row'));
      tabla.querySelectorAll('tbody tr').forEach((tr) => {
        Array.from(tr.children).forEach((td, i) => {
          td.setAttribute('role', 'cell');
          if (textos[i]) td.setAttribute('data-label', textos[i]);
        });
      });
    });
  }

  /** Las barras de pestañas se desplazan en pantallas angostas: la activa queda siempre a la vista. */
  let pestanas = '';
  function mostrarPestanaActiva(root) {
    const activas = Array.from(root.querySelectorAll('.tabs__tab.is-on'));
    const clave = activas.map((t) => t.id).join() + window.innerWidth;
    if (clave === pestanas) return;
    pestanas = clave;
    activas.forEach((t) => {
      const barra = t.parentNode;
      if (barra.scrollWidth > barra.clientWidth) barra.scrollLeft = t.offsetLeft - (barra.clientWidth - t.offsetWidth) / 2;
    });
  }

  function afterRender(root) {
    adaptarTablas(root);
    mostrarPestanaActiva(root);
  }

  /** Avisa al cruzar un punto de corte para volver a pintar. */
  function onChange(fn) {
    [MOVIL, TABLET, COMPACTO].forEach((m) => m.addEventListener('change', fn));
  }

  App.responsive = { esMovil, menuPanel, vistaNav, afterRender, onChange };
})();
