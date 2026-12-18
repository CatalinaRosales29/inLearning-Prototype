/**
 * Arranque de Gestión Académica: crea el store, compone el layout y enruta el contenido.
 * En Angular: AppComponent (layout) + Router (contenido) + servicios de estado.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});

  /* ------------------------------------------------------------------ */
  /* Contexto compartido                                                  */
  /* ------------------------------------------------------------------ */
  let pedida = null;
  try { pedida = new URLSearchParams(window.location.search).get('inst'); } catch (e) { /* sin parámetros */ }
  // Sin sesión no se carga nada: se vuelve al login.
  if (!App.access.abrir(pedida)) {
    window.location.replace('index.html');
    return;
  }
  App.access.vigilarSesion();
  const inst = App.access.inst;
  const store = App.createStore(App.gestionState.initialState());
  App.ctx = {
    store: store,
    instName: App.data.instituciones.names[inst] || 'Zegel IPAE',
    instShort: App.data.instituciones.short[inst] || 'Zegel',
  };

  /* Módulos, opciones y sedes sin permiso: el cambio de estado se revierte. */
  store.use(App.access.middleware);

  /* Volver a la página 1 cuando cambian los filtros de una tabla paginada. */
  const FILTERS = {
    perm: ['pTipo', 'pPeriodo', 'pSede', 'pSearch'],
    promos: ['fPeriodo', 'fProducto', 'fEstado', 'search'],
    secs: ['secPromo'],
  };
  store.use((prev, next) => {
    let pg = null;
    Object.keys(FILTERS).forEach((k) => {
      if (FILTERS[k].some((f) => prev[f] !== next[f]) && next.pg[k].page !== 1) {
        pg = pg || Object.assign({}, next.pg);
        pg[k] = Object.assign({}, pg[k], { page: 1 });
      }
    });
    return pg ? { pg: pg } : null;
  });

  /* ------------------------------------------------------------------ */
  /* Enrutado del contenido principal                                     */
  /* ------------------------------------------------------------------ */
  /** Módulo y opción activos del menú (título del estado vacío de la Vista mejorada). */
  function actual(s) {
    if (s.tab === 'Dashboard') return { modulo: 'Inicio', label: 'Dashboard' };
    const g = App.nav.groups(s).find((x) => x.kids.some((k) => k[2]));
    const k = g && g.kids.find((x) => x[2]);
    return k ? { modulo: g.label, label: k[0] } : { modulo: s.tab, label: s.tab };
  }

  /**
   * Modo de visualización: el flujo construido solo se muestra con «Propuesta UX».
   * Con «Vista mejorada» (por defecto) el área de contenido muestra un estado vacío;
   * Configuración se muestra siempre porque ahí se elige el modo.
   */
  function content(s) {
    if (s.tab !== 'Configuración' && !App.vistaModo.esUX(s)) {
      // Vistas mejoradas ya construidas
      if (s.tab === 'Dashboard') return App.dashboard.render(s); // mismo Dashboard que la Propuesta UX
      if (s.tab === 'Matrícula' && s.matItem === 'genCarga') return App.cargaHabilMejorada.render(s);
      if (s.tab === 'Matrícula' && s.matItem === 'genCargaExt') return App.cargaHabilExtMejorada.render(s);
      if (s.tab === 'Matrícula' && s.matItem === 'batch') return App.preMatriculaMejorada.render(s);
      if (s.tab === 'Matrícula' && s.matItem === 'preInsc') return App.preInscripcionMejorada.render(s);
      if (s.tab === 'Matrícula' && s.matItem === 'preMat') return App.preMatMejorada.render(s);
      const a = actual(s);
      return App.vistaModo.vacio(App.ui.crumbs(['Inicio', a.modulo], a.label), a.label, a.modulo);
    }
    return flujo(s);
  }

  /** Flujo interno construido (Propuesta UX). */
  function flujo(s) {
    switch (s.tab) {
      case 'Dashboard':
        return App.dashboard.render(s);
      case 'Programación':
        if (s.view === 'secs') return App.secciones.render(s);
        if (s.view === 'hors') return App.horarios.render(s);
        if (App.nav.progSubOf(s.view)) return App.moduloPendiente.render(s);
        return App.promociones.render(s);
      case 'Matrícula':
        if (s.matItem === 'perm') {
          return s.mview === 'form' && s.wiz ? App.permisoForm.renderPage(s) : App.permisosLista.render(s);
        }
        if (s.matItem === 'genCarga') return App.cargaHabil.render(s);
        if (s.matItem === 'batch') return App.preMatricula.render(s);
        if (s.matItem === 'preInsc') return App.preInscripcion.render(s);
        if (s.matItem === 'distGrp') return App.distribucionGrupos.render(s);
        if (s.matItem === 'cambioHor') return App.cambioHorario.render(s);
        if (s.matItem === 'cons-ext') return App.retirosAula.render(s);
        return App.matriculaOtra.render(s);
      case 'Interface':
        return App.interfaceUnif.render(s);
      case 'Configuración':
        return App.configuracion.render(s);
      default:
        return App.moduloPendiente.render(s);
    }
  }

  /** Modales y paneles del flujo construido (Propuesta UX). En Vista mejorada solo se usa el del Dashboard. */
  function overlays(s) {
    return (
      App.permisoForm.renderOverlay(s) +
      App.promocionModal.render(s) +
      App.dashboard.renderOverlay(s) +
      App.permisosLista.deleteDialog(s)
    );
  }

  function view(s) {
    const nav = App.responsive.vistaNav(s);
    return (
      App.feedback.renderBanner(s) +
      '<div class="zg-app" data-key="app" data-theme="' + s.theme + '" data-flat="' + (s.flat ? '1' : '0') + '" data-sombras="' + (s.sombras ? '1' : '0') + '">' +
      App.rail.render(nav) +
      App.sidebar.render(nav) +
      App.tooltip.render(nav) +
      '<div class="shell-col">' +
      App.navbar.render(nav) +
      '<main class="main" data-key="main"><div class="main__inner">' +
      content(s) +
      '</div></main></div>' +
      (App.vistaModo.esUX(s) ? overlays(s) : App.dashboard.renderOverlay(s)) +
      App.feedback.renderToast(s) +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------ */
  /* Render                                                               */
  /* ------------------------------------------------------------------ */
  const root = document.getElementById('app');
  function paint(s) {
    App.morph(root, view(s));
    App.responsive.afterRender(root); // primero: puede cambiar el alto de las tablas
    App.PSelect.afterRender();
    App.permisosLista.measureTabs();
  }

  store.subscribe(paint);
  App.events.init();
  App.PSelect.initGlobal();
  paint(store.get());
  if (App.access.denegada) App.feedback.showBanner('No tienes acceso a la institución solicitada. Se abrió ' + App.ctx.instName + '.');

  // ?ir= : enlace directo desde una notificación de Configuración general.
  let ir = null;
  try { ir = new URLSearchParams(window.location.search).get('ir'); } catch (e) { /* sin parámetros */ }
  if (App.data.notificacionesConfig.some((n) => n.inst && n.ir === ir)) store.set(App.nav.itemPatch(ir));

  // Al cruzar un punto de corte se cierra el panel de navegación y se vuelve a pintar.
  App.responsive.onChange(() => store.set({ navOpen: false }));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && store.get().navOpen) store.set({ navOpen: false });
  });

  window.addEventListener('resize', App.permisosLista.measureTabs);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(App.permisosLista.measureTabs);
})();
