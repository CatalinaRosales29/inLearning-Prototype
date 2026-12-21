/**
 * Menú lateral de Configuración general: misma estructura que el del sistema (sidebar.js),
 * con el logo de inLearning en lugar de la institución y cuatro secciones.
 * En Angular: <app-config-sidebar>.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const store = () => App.ctx.store;

  const ITEMS = [
    { id: 'usuarios', label: 'Usuarios', icon: 'user' },
    { id: 'roles', label: 'Roles', icon: 'perm' },
    { id: 'auditoria', label: 'Auditoría', icon: 'cambioHor' },
    { id: 'visualizacion', label: 'Visualización', icon: 'conf' },
  ];

  const found = (s) => {
    const q = App.format.norm(s.navQ);
    const ok = (i) => !App.configVistas || App.configVistas.permitida(i.id);
    return ITEMS.filter((i) => ok(i) && App.format.norm(i.label).includes(q));
  };

  function item(s, i) {
    const on = s.confView === i.id;
    return (
      '<button type="button" class="' + App.cx('sb__item', on && 'is-on') + '" aria-label="' + esc(i.label) + '"' + (on ? ' aria-current="page"' : '') +
      ' data-key="it-' + i.id + '" data-click="conf.item:' + i.id + '" data-tip="' + esc(i.label) + '" data-tip-if="collapsed"' +
      ' data-enter="tip.show" data-leave="tip.hide" data-focus="tip.show" data-blur="tip.hide">' +
      App.icon(i.icon, 18) +
      (s.collapsed ? '' : '<span class="sb__label">' + esc(i.label) + '</span>') +
      '</button>'
    );
  }

  function render(s) {
    const list = found(s);
    const title = (s.navQ || '').trim() ? 'RESULTADOS' : 'CONFIGURACIÓN';
    return (
      (s.navOpen ? '<div class="nav-scrim" data-key="nav-scrim" data-click="nav.closePanel"></div>' : '') +
      '<aside class="' + App.cx('sb', s.navOpen && 'is-panel-open') + '" id="menu-lateral" data-key="sidebar" style="--sb-w:' + (s.collapsed ? '72px' : '232px') + '">' +
      '<div class="' + App.cx('sb__brand sb__brand--inl', s.collapsed && 'is-mini') + '">' +
      '<img class="sb__logo-inl" src="assets/img/inlearning-logo.png" width="136" height="46" alt="inLearning">' +
      '<button type="button" class="sb__close" aria-label="Cerrar menú" data-click="nav.closePanel">' + App.icon('close', 18) + '</button>' +
      '</div>' +
      '<div class="sb__rule"></div>' +
      (s.collapsed
        ? '<div class="sb__collapsed-gap"></div>'
        : '<div class="sb__search"><span class="sb__search-field" data-pc-name="iconfield">' +
          '<span class="sb__search-icon" data-pc-name="inputicon">' + App.icon('search', 14) + '</span>' +
          '<input id="sb-search" class="sb__search-input" data-pc-name="inputtext" type="text" autocomplete="off" value="' + esc(s.navQ) + '"' +
          ' placeholder="Buscar módulos" aria-label="Buscar módulos" data-input="nav.search" data-keydown="conf.searchKey"></span></div>' +
          '<div class="sb__section"><span class="sb__section-rule"></span><span>' + title + '</span><span class="sb__section-rule sb__section-rule--fill"></span></div>') +
      '<nav class="sb__nav" aria-label="Configuración">' +
      (s.collapsed ? found(Object.assign({}, s, { navQ: '' })) : list).map((i) => item(s, i)).join('') +
      (!s.collapsed && !list.length ? '<div class="sb__empty">Sin resultados para “' + esc(s.navQ) + '”</div>' : '') +
      '</nav></aside>'
    );
  }

  const go = (id) => store().set({ confView: id, navQ: '', navOpen: false, tip: null });

  App.actions.register({
    'conf.item': (ctx) => go(ctx.arg),
    'conf.searchKey': (ctx) => {
      if (ctx.ev.key === 'Escape') store().set({ navQ: '' });
      if (ctx.ev.key === 'Enter') {
        const first = found(store().get())[0];
        if (first) go(first.id);
      }
    },
  });

  App.configSidebar = { render };
})();
