/**
 * Navegación entre módulos (equivalente al Router de Angular).
 *
 * Rutas del prototipo (todas dentro de gestion-academica.html):
 *   tab = Dashboard | Programación | Matrícula | Interface | Descuentos | Configuración
 *   (Configuración no está en el menú: se abre desde el desplegable de perfil del navbar)
 *   Programación: view = promos | secs | hors
 *   Matrícula:    matItem = perm | genCarga | <otras opciones>; mview = list | form
 *   Interface:    intItem = intUpd (Actualización de Interface) | distGrp | distSec
 *
 * Menú lateral único (P3): secciones MÓDULOS (generales) y MATRÍCULA (Matrícula e Interface).
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const store = () => App.ctx.store;

  const ALL_TABS = ['Dashboard', 'Programación', 'Matrícula', 'Interface', 'Descuentos'];
  /** Módulos habilitados para el perfil. */
  const tabs = () => ALL_TABS.filter(App.access.canTab);
  const MOD_TAB = { mat: 'Matrícula', matx: 'Matrícula', int: 'Interface', conf: 'Configuración', prog: 'Programación' };
  const RAIL_ICON = { Dashboard: 'railHome', 'Programación': 'railProg', 'Matrícula': 'railMat', Interface: 'railInt', Descuentos: 'railDesc', 'Configuración': 'railConf' };

  /** Submódulo de la sección MATRÍCULA (GUPTA, Consultas…) al que pertenece una opción. */
  const subOf = (id) => App.data.matSubmodulos.find((g) => g.items.some((i) => i[0] === id)) || null;

  /** Patch de estado para abrir una opción del menú lateral. */
  function itemPatch(id) {
    if (subOf(id)) return { tab: 'Matrícula', matItem: id, wiz: null };
    if (id === 'perm') return { tab: 'Matrícula', matItem: 'perm', mview: 'list', wiz: null };
    if (id === 'conf') return { tab: 'Configuración' };
    if (App.data.intItems.some((i) => i[0] === id)) return { tab: 'Interface', intItem: id };
    if (id === 'promos' || id === 'secs' || id === 'hors') return { view: id, tab: 'Programación' };
    return { tab: 'Matrícula', matItem: id, wiz: null };
  }

  /** Vista activa de Interface (por defecto, Actualización de Interface). */
  const intItem = (s) => s.intItem || 'intUpd';

  /** Opciones del menú plano (P1/P2) o resultados de búsqueda. */
  function navList(s) {
    const isMat = s.tab === 'Matrícula';
    const isConf = s.tab === 'Configuración';
    const isInt = s.tab === 'Interface';
    const nv = (v) => s.view === v && s.tab === 'Programación';
    const all = App.data.matItems
      .map(([id, label]) => ({ id: id, mod: 'mat', label: label, active: isMat && s.matItem === id, white: false }))
      .concat(App.data.matSubmodulos.reduce((acc, g) => acc.concat(g.items.map(([id, label]) => ({ id: id, mod: 'matx', icon: g.icon, label: label, active: isMat && s.matItem === id, white: false }))), []))
      .concat(App.data.intItems.map(([id, label]) => ({ id: id, mod: 'int', label: label, active: isInt && intItem(s) === id, white: false })))
      .concat([
        { id: 'conf', mod: 'conf', label: 'Formularios', active: isConf, white: false },
        // En el diseño «Promociones» inactiva se muestra en blanco (se conserva tal cual).
        { id: 'promos', mod: 'prog', label: 'Promociones', active: nv('promos'), white: true },
        { id: 'secs', mod: 'prog', label: 'Secciones', active: nv('secs'), white: false },
        { id: 'hors', mod: 'prog', label: 'Horarios', active: nv('hors'), white: false },
      ])
      .filter((i) => App.access.canTab(MOD_TAB[i.mod]));
    const q = App.format.norm(s.navQ || '');
    const cur = isMat ? 'mat' : isConf ? 'conf' : isInt ? 'int' : 'prog';
    return q ? all.filter((i) => App.format.norm(i.label).includes(q)) : all.filter((i) => i.mod === cur);
  }

  /**
   * Grupos del menú lateral único (Propuesta 3), en orden de aparición.
   * sec: sección (nivel 1) bajo la que se listan; el sidebar pinta su encabezado al cambiar.
   * here: grupo actual cuando varios comparten pestaña (Matrícula y sus submódulos).
   */
  const SECCIONES = { mod: 'MÓDULOS', mat: 'MATRÍCULA' };
  function groups(s) {
    const nv = (v) => s.view === v && s.tab === 'Programación';
    return [
      { id: 'home', sec: 'mod', label: 'Inicio', tab: 'Dashboard', icon: 'gHome', kids: [] },
      {
        id: 'prog', sec: 'mod', label: 'Programación', tab: 'Programación', icon: 'gProg',
        kids: [['Promociones', 'promos', nv('promos')], ['Secciones', 'secs', nv('secs')], ['Horarios', 'hors', nv('hors')]],
      },
      { id: 'desc', sec: 'mod', label: 'Descuentos', tab: 'Descuentos', icon: 'gDesc', kids: [] },
      {
        id: 'mat', sec: 'mat', label: 'Matrícula', tab: 'Matrícula', icon: 'gMat',
        here: s.tab === 'Matrícula' && !subOf(s.matItem),
        kids: App.data.matItems.map(([id, label]) => [label, id, s.tab === 'Matrícula' && s.matItem === id]),
      },
    ].concat(
      App.data.matSubmodulos.map((g) => ({
        id: g.id, sec: 'mat', label: g.label, tab: 'Matrícula', icon: g.icon,
        here: s.tab === 'Matrícula' && subOf(s.matItem) === g,
        kids: g.items.map(([id, label]) => [label, id, s.tab === 'Matrícula' && s.matItem === id]),
      })),
      {
        id: 'int', sec: 'mat', label: 'Interface', tab: 'Interface', icon: 'gInt',
        kids: App.data.intItems.map(([id, label]) => [label, id, s.tab === 'Interface' && intItem(s) === id]),
      }
    ).filter((g) => App.access.canTab(g.tab));
  }

  /** true si el sistema está dentro del selector de institución. */
  function enMalla() {
    const framed = window.parent !== window;
    let inHub = false;
    try {
      inHub = framed && /seleccion-institucion/.test(window.parent.location.pathname);
    } catch (e) {
      // Con file:// el navegador no deja leer la URL del padre: el único marco que
      // carga este sistema es el selector, así que se le avisa igualmente.
      inHub = framed;
    }
    return inHub;
  }

  function backToMalla() {
    if (enMalla()) window.parent.postMessage({ type: 'inl-back' }, '*');
    else window.location.href = 'seleccion-institucion.html';
  }

  function logout() {
    App.access.logout();
    if (enMalla()) window.parent.postMessage({ type: 'inl-logout' }, '*');
    else window.location.href = 'index.html';
  }

  const closeMenus = { notifOpen: false, userOpen: false, navOpen: false };

  App.actions.register({
    'nav.tab': (ctx) => store().set({ tab: ctx.arg, navOpen: false }),
    'nav.item': (ctx) => {
      const patch = Object.assign(itemPatch(ctx.arg), { tip: null, navOpen: false });
      if (ctx.data.group) patch.openGroup = ctx.data.group;
      store().set(patch);
    },
    'nav.group': (ctx) => {
      const s = store().get();
      const g = groups(s).find((x) => x.id === ctx.arg);
      if (!g) return;
      if (!g.kids.length) return store().set({ tab: g.tab, openGroup: null, tip: null, navOpen: false });
      const open = ctx.data.open === 'true';
      store().set(Object.assign({ openGroup: open ? null : g.id, tip: null }, App.responsive.menuPanel() ? null : { collapsed: false }));
    },
    // Escritorio: pliega el menú. Tablet y móvil: abre o cierra el panel deslizable.
    'nav.toggleSidebar': () => {
      const s = store().get();
      store().set(App.responsive.menuPanel() ? { navOpen: !s.navOpen } : { collapsed: !s.collapsed });
    },
    'nav.closePanel': () => store().set({ navOpen: false }),
    'nav.dashboard': () => store().set(Object.assign({ tab: 'Dashboard' }, closeMenus)),
    'nav.back': backToMalla,
    'nav.search': (ctx) => store().set({ navQ: ctx.value }),
    'nav.searchKey': (ctx) => {
      const e = ctx.ev;
      if (e.key === 'Escape') store().set({ navQ: '' });
      if (e.key === 'Enter') {
        const first = navList(store().get())[0];
        if (first) store().set(Object.assign(itemPatch(first.id), { navQ: '', navOpen: false }));
      }
    },
  });

  App.nav = { tabs, logout, RAIL_ICON, SECCIONES, subOf, itemPatch, navList, groups, intItem, backToMalla };
})();
