/**
 * Arranque de Configuración general (configuracion.html): mismo shell que Gestión Académica,
 * con el tema inLearning y sin institución. Se abre desde el menú de perfil del selector.
 * En Angular: ruta /configuracion con su propio layout.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});

  const perfil = App.access.perfil();
  if (!perfil || !App.access.canTab('Configuración')) {
    window.location.replace(perfil ? 'seleccion-institucion.html' : 'index.html');
    return;
  }
  App.access.vigilarSesion();
  App.data.session.user = { name: perfil.nombre, role: perfil.label, photo: null };
  App.data.notificaciones = App.data.notificacionesConfig;

  const ls = (k) => App.storage.get(App.KEYS[k]);
  const store = App.createStore({
    // Navegación (navMode p3: barra superior sin pestañas de módulos)
    tab: 'Configuración', confView: 'usuarios', navMode: 'p3', navQ: '', collapsed: false, navOpen: false, tip: null,
    // Usuarios
    usuarios: App.data.usuarios.USUARIOS, nextUsrId: App.data.usuarios.USUARIOS.length + 1,
    uApp: 'Todos', uRol: 'Todos', uEstado: 'Todos', uSearch: '', uConfirm: null, uForm: null, uErr: {},
    // Roles
    roles: App.data.roles.ROLES, nextRolId: App.data.roles.ROLES.length + 1, rVer: null, rConfirm: null, rForm: null, rErr: {},
    // Auditoría
    aMod: 'Todos', aUsr: 'Todos', aFecha: 'Todas', aSearch: '',
    audSel: [], audMenu: false, audVer: null,
    pg: { usr: { page: 1, size: 10 }, rol: { page: 1, size: 10 }, aud: { page: 1, size: 10 } },
    // Navbar / mensajes
    ...App.notificaciones.inicial(), userOpen: false, toast: null, toastOut: false, psOpen: null,
    // Preferencias de interfaz guardadas
    flat: ls('flat') !== '0', sombras: ls('sombras') !== '0',
    vistaModo: App.vistaModo.inicial(),
  });
  // Con el menú oculto (tablet y móvil) el navbar muestra este nombre.
  App.ctx = { store: store, instName: 'Configuración' };

  /** Visualización: selector del modo de visualización (siempre disponible). */
  const visualizacion = {
    render: (s) =>
      App.ui.crumbs(['Inicio', 'Configuración'], 'Visualización') +
      App.ui.pageHead('Visualización', 'Preferencias de visualización del sistema. Los cambios se guardan en este navegador.') +
      App.vistaModo.selector(s),
  };
  const VISTAS = { usuarios: App.usuarios, roles: App.roles, auditoria: App.auditoria, visualizacion: visualizacion };
  // ?vista= : enlace directo desde una notificación de Gestión Académica.
  const pedida = new URLSearchParams(window.location.search).get('vista');
  if (Object.keys(VISTAS).includes(pedida)) store.set({ confView: pedida });
  /** Usuarios, Roles y Auditoría se muestran igual en «Vista mejorada» y en «Propuesta UX». */
  const content = (s) => VISTAS[s.confView].render(s);

  function view(s) {
    const nav = App.responsive.vistaNav(s);
    return (
      '<div class="zg-app" data-key="app" data-theme="inlearning" data-flat="' + (s.flat ? '1' : '0') + '" data-sombras="' + (s.sombras ? '1' : '0') + '">' +
      App.configSidebar.render(nav) +
      App.tooltip.render(nav) +
      '<div class="shell-col">' + App.navbar.render(nav) +
      '<main class="main" data-key="main"><div class="main__inner">' + content(s) + '</div></main></div>' +
      App.usuarioModal.render(s) +
      App.usuarios.dialog(s) +
      App.roles.detalle(s) +
      App.rolModal.render(s) +
      App.roles.dialog(s) +
      App.auditoria.detalle(s) +
      App.feedback.renderToast(s) +
      '</div>'
    );
  }

  const root = document.getElementById('app');
  function paint(s) {
    App.morph(root, view(s));
    App.responsive.afterRender(root);
    App.PSelect.afterRender();
  }

  store.subscribe(paint);
  App.events.init();
  App.PSelect.initGlobal();
  paint(store.get());

  App.responsive.onChange(() => store.set({ navOpen: false }));
  document.addEventListener('keydown', (e) => {
    // Escape cierra primero el desplegable abierto (lo resuelve PSelect) y luego el diálogo.
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    store.set({ navOpen: false, uForm: null, uConfirm: null, rForm: null, rVer: null, rConfirm: null, audMenu: false });
    App.auditoria.cerrar();
  });
})();
