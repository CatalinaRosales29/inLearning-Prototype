/**
 * Menú lateral: marca de la institución, buscador de módulos, título de sección,
 * opciones (planas o agrupadas según la propuesta de navegación). «Volver a la malla» está en el navbar
 * («Malla»), así el menú usa todo el alto.
 * En Angular: <app-sidebar>.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;

  function width(s) {
    if (s.navMode === 'p2' && s.tab === 'Dashboard') return '0px';
    return s.collapsed ? '72px' : '232px';
  }

  function sideTitle(s) {
    if ((s.navQ || '').trim()) return 'RESULTADOS';
    if (s.navMode === 'p3') return ''; // Dashboard va sin encabezado, directo bajo el buscador
    return s.tab === 'Matrícula' ? 'MATRÍCULA' : s.tab === 'Configuración' ? 'CONFIGURACIÓN' : s.tab === 'Interface' ? 'INTERFACE' : s.tab === 'Descuentos' ? 'DESCUENTOS' : 'PROGRAMACIÓN';
  }

  function flatItems(s) {
    return App.nav.navList(s).map((i) =>
      '<button type="button" class="' + App.cx('sb__item', i.active ? 'is-on' : i.white && 'is-white') + '" aria-label="' + esc(i.label) + '"' +
      ' data-key="it-' + i.id + '" data-click="nav.item:' + i.id + '" data-tip="' + esc(i.label) + '"' +
      ' data-enter="tip.show" data-leave="tip.hide" data-focus="tip.show" data-blur="tip.hide">' +
      App.icon(i.icon || i.id, 18) +
      (s.collapsed ? '' : '<span class="sb__label">' + esc(i.label) + '</span>') +
      '</button>'
    ).join('');
  }

  /** Encabezado de sección (nivel 1) dentro del menú agrupado; plegado, solo la línea. */
  function sectionHead(s, sec) {
    if (s.collapsed) return '<div class="sb__section-sep" aria-hidden="true" data-key="sec-' + sec + '"></div>';
    return '<div class="sb__section sb__section--nav" role="presentation" data-key="sec-' + sec + '"><span class="sb__section-rule"></span>' +
      '<span>' + esc(App.nav.SECCIONES[sec]) + '</span><span class="sb__section-rule sb__section-rule--fill"></span></div>';
  }

  function groupItems(s) {
    const G = App.nav.groups(s);
    // Pantallas fuera del menú (p. ej. Configuración, desde el perfil) no resaltan ningún grupo.
    const curG = (G.find((g) => (g.here === undefined ? g.tab === s.tab : g.here)) || {}).id || null;
    const openId = s.openGroup === undefined ? curG : s.openGroup;
    return G.map((g, i) => {
      // La primera sección (Dashboard) no lleva encabezado.
      const head = i > 0 && g.sec !== G[i - 1].sec ? sectionHead(s, g.sec) : '';
      const leaf = !g.kids.length;
      const here = g.id === curG;
      const open = !leaf && openId === g.id && !s.collapsed;
      const cls = App.cx('sb__item sb__group', leaf && here && 'is-on', open && 'is-open', here && 'is-here');
      const kids = open
        ? '<div class="sb__kids" role="group" aria-label="' + esc(g.label) + '">' +
          g.kids.map(([label, id, on]) =>
            '<button type="button" class="' + App.cx('sb__kid', on && 'is-on') + '"' + (on ? ' aria-current="page"' : '') +
            ' data-key="k-' + id + '" data-click="nav.item:' + id + '" data-group="' + g.id + '" data-tip="' + esc(label) + '" data-tip-if="long"' +
            ' data-enter="tip.show" data-leave="tip.hide" data-focus="tip.show" data-blur="tip.hide">' +
            '<span class="sb__bullet" aria-hidden="true"></span><span class="sb__label">' + esc(label) + '</span></button>'
          ).join('') +
          '</div>'
        : '';
      return (
        head +
        '<div class="sb__group-wrap" data-key="g-' + g.id + '">' +
        '<button type="button" class="' + cls + '" aria-label="' + esc(g.label) + '" aria-expanded="' + open + '" data-open="' + open + '"' +
        ' data-click="nav.group:' + g.id + '" data-tip="' + esc(g.label) + '" data-tip-if="collapsed"' +
        ' data-enter="tip.show" data-leave="tip.hide" data-focus="tip.show" data-blur="tip.hide">' +
        App.icon(g.icon, 18) +
        (s.collapsed ? '' : '<span class="sb__label">' + esc(g.label) + '</span>' + App.icon('chevRight', 16, { sw: 2.2, cls: 'sb__chev' }).replace('<svg', leaf ? '<svg style="display:none"' : '<svg')) +
        '</button>' + kids + '</div>'
      );
    }).join('');
  }

  function render(s) {
    const labels = !s.collapsed;
    const q = !!(s.navQ || '').trim();
    const p3 = s.navMode === 'p3';
    const list = App.nav.navList(s);
    const title = sideTitle(s);

    return (
      // Velo del panel deslizable (tablet y móvil); en escritorio no se muestra.
      (s.navOpen ? '<div class="nav-scrim" data-key="nav-scrim" data-click="nav.closePanel"></div>' : '') +
      '<aside class="' + App.cx('sb', s.navOpen && 'is-panel-open') + '" id="menu-lateral" data-key="sidebar" style="--sb-w:' + width(s) + '">' +
      '<div class="sb__brand">' +
      '<img class="sb__logo-new" src="assets/img/sidebar-zegel.svg" alt="Zegel">' +
      '<div class="sb__logo-alt" aria-hidden="true"></div>' +
      (labels ? '<div class="sb__brand-text"><span class="sb__inst">' + esc(App.ctx.instName) + '</span><span class="sb__app">Gestión académica</span></div>' : '') +
      '<button type="button" class="sb__close" aria-label="Cerrar menú" data-click="nav.closePanel">' + App.icon('close', 18) + '</button>' +
      '</div>' +
      '<div class="sb__rule"></div>' +
      (labels
        ? '<div class="sb__search"><span class="sb__search-field" data-pc-name="iconfield">' +
          '<span class="sb__search-icon" data-pc-name="inputicon">' + App.icon('search', 14, { sw: 2.2 }) + '</span>' +
          '<input id="sb-search" class="sb__search-input" data-pc-name="inputtext" type="text" autocomplete="off" value="' + esc(s.navQ) + '"' +
          ' placeholder="Buscar módulos" aria-label="Buscar módulos" data-input="nav.search" data-keydown="nav.searchKey">' +
          '</span></div>' +
          (title
            ? '<div class="sb__section"><span class="sb__section-rule"></span><span>' + esc(title) + '</span><span class="sb__section-rule sb__section-rule--fill"></span></div>'
            : '<div class="sb__search-gap"></div>')
        : '<div class="sb__collapsed-gap"></div>') +
      '<nav class="sb__nav">' +
      (p3 && !q ? groupItems(s) : flatItems(s)) +
      (q && !list.length ? '<div class="sb__empty">Sin resultados para “' + esc(s.navQ) + '”</div>' : '') +
      '</nav>' +
      '</aside>'
    );
  }

  App.sidebar = { render };
})();
