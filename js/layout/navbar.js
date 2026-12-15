/**
 * Barra superior: botón de menú, pestañas de módulos (Propuesta 1), «Malla» (volver a la malla),
 * notificaciones y menú de perfil. En Angular: <app-navbar>.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const store = () => App.ctx.store;

  const closeAll = { notifOpen: false, userOpen: false };

  function menuBtn(s) {
    return '<button type="button" class="nb__menu" title="Menú" aria-label="Menú" aria-controls="menu-lateral"' +
      (App.responsive.menuPanel() ? ' aria-expanded="' + !!s.navOpen + '"' : '') +
      ' data-click="nav.toggleSidebar">' + App.icon('menu', 20) + '</button>';
  }

  function tabs(s) {
    return (
      '<nav class="nb__tabs">' +
      App.nav.tabs().map((t) =>
        '<button type="button" class="' + App.cx('nb__tab', s.tab === t && 'is-on') + '" data-click="nav.tab:' + t + '">' +
        esc(t) + '<span class="nb__tab-line"></span></button>'
      ).join('') +
      '</nav>'
    );
  }

  function notifPanel(s) {
    return (
      '<div class="notif" data-key="notif">' +
      '<div class="notif__head"><span class="notif__title">Notificaciones</span>' +
      '<button type="button" class="notif__mark" data-click="navbar.markRead">Marcar como leídas</button></div>' +
      App.data.notificaciones.map((n, i) =>
        '<div class="' + App.cx('notif__item', i < s.unread && 'is-unread') + '"><span class="notif__dot"></span>' +
        '<div class="notif__body"><span class="notif__text">' + esc(n.text) + '</span><span class="notif__time">' + esc(n.time) + '</span></div></div>'
      ).join('') +
      '</div>'
    );
  }

  function userMenu(s) {
    const u = App.data.session.user;
    return (
      '<div class="umenu" role="menu" aria-label="Perfil" data-key="umenu" data-keydown="navbar.menuKey">' +
      '<div class="umenu__head"><span class="umenu__name">' + esc(u.name) + '</span><span class="umenu__role">' + esc(u.role) + '</span></div>' +
      '<button type="button" role="menuitem" class="umenu__item" data-click="navbar.close">' + App.icon('user', 17) + 'Mi perfil</button>' +
      App.when(App.access.canTab('Configuración'), '<button type="button" role="menuitem" class="' + App.cx('umenu__item', s.tab === 'Configuración' && 'is-on') + '"' + (s.tab === 'Configuración' ? ' aria-current="page"' : '') + ' data-click="navbar.config">' + App.icon('gear', 17) + 'Configuración</button>') +
      '<div class="umenu__div"></div>' +
      '<button type="button" role="menuitem" class="umenu__item umenu__item--danger" data-click="navbar.logout">' + App.icon('logout', 17) + 'Cerrar sesión</button>' +
      '</div>'
    );
  }

  function render(s) {
    const u = App.data.session.user;
    const initials = u.name.split(' ').filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase();
    const p1 = s.navMode !== 'p2' && s.navMode !== 'p3';
    return (
      '<header class="nb" data-key="navbar">' +
      (s.navMode === 'p3' ? menuBtn(s) : '') +
      // Con el menú oculto, el navbar conserva el nombre de la institución (solo tablet y móvil).
      (App.responsive.menuPanel() ? '<span class="nb__inst">' + esc(App.ctx.instName) + '</span>' : '') +
      (p1 ? menuBtn(s) + tabs(s) : '') +
      '<div class="nb__fill"></div>' +
      '<div class="nb__actions">' +
      // «Volver a la malla» vive aquí (antes al pie del menú lateral): secundario y discreto.
      '<button type="button" class="nb__malla" aria-label="Volver a la malla" title="Volver a la malla" data-click="nav.back">' + App.icon('malla', 18) + '<span>Malla</span></button>' +
      '<span class="nb__sep" aria-hidden="true"></span>' +
      '<button type="button" class="nb__icon-btn" title="Notificaciones" data-click="navbar.toggleNotif">' + App.icon('bell', 19, { sw: 1.7 }) +
      (s.unread > 0 ? '<span class="nb__badge">' + s.unread + '</span>' : '') + '</button>' +
      '<button type="button" class="' + App.cx('nb__user', s.userOpen && 'is-open') + '" aria-label="Menú de perfil de ' + esc(u.name) + '" aria-haspopup="menu" aria-expanded="' + !!s.userOpen + '" data-click="navbar.toggleUser">' +
      '<span class="nb__avatar">' + esc(initials) + '</span>' +
      App.icon('chevDown', 14, { stroke: 'var(--color-gray-600)', cls: 'nb__chev' }) +
      '</button>' +
      '</div>' +
      (s.notifOpen || s.userOpen ? '<div class="nb__overlay" data-click="navbar.close"></div>' : '') +
      (s.notifOpen ? notifPanel(s) : '') +
      (s.userOpen ? userMenu(s) : '') +
      '</header>'
    );
  }

  App.actions.register({
    'navbar.close': () => store().set(closeAll),
    'navbar.toggleNotif': () => store().set(Object.assign({}, closeAll, { notifOpen: !store().get().notifOpen })),
    'navbar.toggleUser': () => store().set(Object.assign({}, closeAll, { userOpen: !store().get().userOpen })),
    // Configuración (formularios, navegación, tema…) vive en este desplegable, no en el menú lateral.
    'navbar.config': () => store().set(Object.assign({}, closeAll, { tab: 'Configuración', tip: null })),
    'navbar.markRead': () => store().set({ unread: 0 }),
    'navbar.menuKey': (ctx) => {
      if (ctx.ev.key === 'Escape') store().set(closeAll);
    },
    'navbar.logout': () => App.nav.logout(),
  });

  App.navbar = { render };
})();
