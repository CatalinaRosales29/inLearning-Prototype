/**
 * Navegación entre módulos (equivalente al Router de Angular).
 *
 * Rutas del prototipo (todas dentro de gestion-academica.html):
 *   tab = Dashboard | Programación | Matrícula | Interface | Descuentos | Configuración
 *   (Configuración no está en el menú: se abre desde el desplegable de perfil del navbar)
 *   Programación: view = promos | secs | hors | <opciones simuladas de Reportes>
 *   Descuentos:   descItem = <opciones simuladas de Descuentos y Beneficios>
 *   Matrícula:    matItem = perm | genCarga | <otras opciones>; mview = list | form
 *   Interface:    intItem = intUpd (Actualización de Interface)
 *
 * Menú lateral único (P3): Dashboard (sin encabezado) y secciones DESCUENTOS (Descuentos y Beneficios),
 * MATRÍCULA (Matrícula, sus submódulos e Interface) y PROGRAMACIÓN (Programación y Reportes).
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const store = () => App.ctx.store;

  const ALL_TABS = ['Dashboard', 'Programación', 'Matrícula', 'Interface', 'Descuentos'];
  /** Módulos habilitados para el perfil. */
  const tabs = () => ALL_TABS.filter(App.access.canTab);
  const MOD_TAB = { mat: 'Matrícula', matx: 'Matrícula', int: 'Interface', conf: 'Configuración', prog: 'Programación', desc: 'Descuentos', home: 'Dashboard' };
  const RAIL_ICON = { Dashboard: 'railHome', 'Programación': 'railProg', 'Matrícula': 'railMat', Interface: 'railInt', Descuentos: 'gDesc', 'Configuración': 'railConf' };

  /** Submódulo de la sección MATRÍCULA (GUPTA, Consultas…) al que pertenece una opción. */
  const buscarSub = (grupos, id) => grupos.find((g) => g.items.some((i) => i[0] === id)) || null;
  const subOf = (id) => buscarSub(App.data.matSubmodulos, id);
  /** Ídem para la sección DESCUENTOS y para PROGRAMACIÓN (Reportes). */
  const descSubOf = (id) => buscarSub(App.data.descSubmodulos, id);
  const progSubOf = (id) => buscarSub(App.data.progSubmodulos, id);
  /** Opción activa de Descuentos (por defecto, la primera). */
  const descItem = (s) => s.descItem || App.data.descSubmodulos[0].items[0][0];

  /** Patch de estado para abrir una opción del menú lateral. */
  function itemPatch(id) {
    if (id === 'home') return { tab: 'Dashboard' };
    if (descSubOf(id)) return { tab: 'Descuentos', descItem: id };
    if (progSubOf(id)) return { tab: 'Programación', view: id };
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
    const isDesc = s.tab === 'Descuentos';
    // group: módulo del menú al que pertenece la opción; el buscador también lo tiene en cuenta.
    const planas = (grupos, mod, on) => grupos.reduce((acc, g) =>
      acc.concat(g.items.map(([id, label]) => ({ id: id, mod: mod, icon: g.icon, group: g.label, label: label, active: on(id), white: false }))), []);
    const all = [{ id: 'home', mod: 'home', icon: 'gHome', label: 'Dashboard', active: s.tab === 'Dashboard', white: false }]
      .concat(planas(App.data.descSubmodulos, 'desc', (id) => isDesc && descItem(s) === id))
      .concat(App.data.matItems
      .map(([id, label]) => ({ id: id, mod: 'mat', group: 'Matrícula', label: label, active: isMat && s.matItem === id, white: false })))
      .concat(planas(App.data.matSubmodulos, 'matx', (id) => isMat && s.matItem === id))
      .concat(App.data.intItems.map(([id, label]) => ({ id: id, mod: 'int', group: 'Interface', label: label, active: isInt && intItem(s) === id, white: false })))
      .concat([
        { id: 'conf', mod: 'conf', label: 'Formularios', active: isConf, white: false },
        // En el diseño «Promociones» inactiva se muestra en blanco (se conserva tal cual).
        { id: 'promos', mod: 'prog', group: 'Programación', label: 'Promociones', active: nv('promos'), white: true },
        { id: 'secs', mod: 'prog', group: 'Programación', label: 'Secciones', active: nv('secs'), white: false },
        { id: 'hors', mod: 'prog', group: 'Programación', label: 'Horarios', active: nv('hors'), white: false },
      ])
      .concat(planas(App.data.progSubmodulos, 'prog', nv))
      // Módulo permitido y, si la opción figura en la matriz de permisos, con «Ver».
      .filter((i) => App.access.canTab(MOD_TAB[i.mod]) && App.access.canItem(i.id));
    const q = App.format.norm(s.navQ || '');
    const cur = isMat ? 'mat' : isConf ? 'conf' : isInt ? 'int' : isDesc ? 'desc' : 'prog';
    if (!q) return all.filter((i) => i.mod === cur);
    // Primero las opciones cuyo nombre coincide; luego las del módulo buscado (p. ej. «Beneficios»).
    const tiene = (t) => App.format.norm(t || '').includes(q);
    return all.filter((i) => tiene(i.label)).concat(all.filter((i) => !tiene(i.label) && tiene(i.group)));
  }

  /**
   * Grupos del menú lateral único (Propuesta 3), en orden de aparición.
   * sec: sección (nivel 1) bajo la que se listan; el sidebar pinta su encabezado al cambiar ('mod' no lleva).
   * here: grupo actual cuando varios comparten pestaña (Matrícula y sus submódulos).
   */
  const SECCIONES = { desc: 'DESCUENTOS', mat: 'MATRÍCULA', prog: 'PROGRAMACIÓN' };
  function groups(s) {
    const nv = (v) => s.view === v && s.tab === 'Programación';
    return [
      { id: 'home', sec: 'mod', label: 'Dashboard', tab: 'Dashboard', icon: 'gHome', kids: [] },
    ].concat(
      App.data.descSubmodulos.map((g) => ({
        id: g.id, sec: 'desc', label: g.label, tab: 'Descuentos', icon: g.icon,
        here: s.tab === 'Descuentos' && descSubOf(descItem(s)) === g,
        kids: g.items.map(([id, label]) => [label, id, s.tab === 'Descuentos' && descItem(s) === id]),
      })),
      {
        id: 'mat', sec: 'mat', label: 'Matrícula', tab: 'Matrícula', icon: 'gMat',
        here: s.tab === 'Matrícula' && !subOf(s.matItem),
        kids: App.data.matItems.map(([id, label]) => [label, id, s.tab === 'Matrícula' && s.matItem === id]),
      },
      App.data.matSubmodulos.map((g) => ({
        id: g.id, sec: 'mat', label: g.label, tab: 'Matrícula', icon: g.icon,
        here: s.tab === 'Matrícula' && subOf(s.matItem) === g,
        kids: g.items.map(([id, label]) => [label, id, s.tab === 'Matrícula' && s.matItem === id]),
      })),
      {
        id: 'int', sec: 'mat', label: 'Interface', tab: 'Interface', icon: 'gInt',
        kids: App.data.intItems.map(([id, label]) => [label, id, s.tab === 'Interface' && intItem(s) === id]),
      },
      {
        id: 'prog', sec: 'prog', label: 'Programación', tab: 'Programación', icon: 'gProg',
        here: s.tab === 'Programación' && !progSubOf(s.view),
        kids: [['Promociones', 'promos', nv('promos')], ['Secciones', 'secs', nv('secs')], ['Horarios', 'hors', nv('hors')]],
      },
      App.data.progSubmodulos.map((g) => ({
        id: g.id, sec: 'prog', label: g.label, tab: 'Programación', icon: g.icon,
        here: s.tab === 'Programación' && progSubOf(s.view) === g,
        kids: g.items.map(([id, label]) => [label, id, nv(id)]),
      }))
    )
      // Opciones sin «Ver» fuera del menú; un grupo sin opciones tampoco se muestra.
      .filter((g) => App.access.canTab(g.tab))
      .map((g) => Object.assign({}, g, { kids: g.kids.filter((k) => App.access.canItem(k[1])) }))
      .filter((g) => g.id === 'home' || g.kids.length);
  }

  /**
   * Ruta del menú lateral para el breadcrumb: «Inicio › módulo › [grupo] › opción».
   * El grupo se agrega solo cuando difiere del módulo (Consultas, Reportes, Beneficios…).
   * label es el texto exacto de la opción en el menú (último elemento del breadcrumb y título H1).
   */
  function ruta(s) {
    if (s.tab === 'Dashboard') return { path: ['Inicio'], label: 'Dashboard', modulo: 'Inicio' };
    if (s.tab === 'Configuración') return { path: ['Inicio', 'Configuración'], label: 'Formularios', modulo: 'Configuración' };
    const g = groups(s).find((x) => x.kids.some((k) => k[2]));
    if (!g) return { path: ['Inicio'], label: s.tab, modulo: s.tab };
    const path = ['Inicio', g.tab].concat(g.label !== g.tab ? [g.label] : []);
    return { path: path, label: g.kids.find((k) => k[2])[0], modulo: g.label };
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
    // Si la opción recordada del módulo no está permitida, se abre la primera que sí lo está.
    'nav.tab': (ctx) => {
      const s = store().get();
      const patch = { tab: ctx.arg, navOpen: false };
      if (!App.access.permitido(Object.assign({}, s, patch))) {
        const g = groups(s).find((x) => x.tab === ctx.arg && x.kids.length);
        if (g) Object.assign(patch, itemPatch(g.kids[0][1]));
      }
      store().set(patch);
    },
    'nav.item': (ctx) => {
      const patch = Object.assign(itemPatch(ctx.arg), { tip: null, navOpen: false });
      // Sin grupo (buscador o enlaces): undefined despliega el grupo de la opción abierta.
      patch.openGroup = ctx.data.group || undefined;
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
        if (first) store().set(Object.assign(itemPatch(first.id), { navQ: '', navOpen: false, openGroup: undefined }));
      }
    },
  });

  App.nav = { tabs, logout, RAIL_ICON, SECCIONES, subOf, descSubOf, progSubOf, descItem, itemPatch, navList, groups, ruta, intItem, backToMalla };
})();
