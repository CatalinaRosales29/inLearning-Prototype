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
    // Usuarios y Roles vienen de localStorage (js/core/db.js) y se guardan allí en cada cambio.
    usuarios: App.data.usuarios.USUARIOS, nextUsrId: App.db.siguienteId(App.data.usuarios.USUARIOS),
    uApp: 'Todos', uRol: 'Todos', uEstado: 'Todos', uSearch: '', uConfirm: null, uForm: null, uErr: {}, uVerClave: false,
    // Roles
    roles: App.data.roles.ROLES, nextRolId: App.db.siguienteId(App.data.roles.ROLES), rVer: null, rConfirm: null, rForm: null, rErr: {}, rOpen: [0],
    // Auditoría
    aMod: 'Todos', aFecha: '', aSearch: '',
    audSel: [], audMenu: false, audVer: null,
    pg: { usr: { page: 1, size: 10 }, rol: { page: 1, size: 10 }, aud: { page: 1, size: 10 } },
    // Navbar / mensajes
    ...App.notificaciones.inicial(), userOpen: false, toast: null, toastOut: false, psOpen: null,
    // Preferencias de interfaz guardadas
    flat: ls('flat') !== '0', sombras: ls('sombras') !== '0',
    vistaModo: App.vistaModo.inicial(),
    colores: App.coloresGraficos.inicial(),
  });
  // Con el menú oculto (tablet y móvil) el navbar muestra este nombre.
  App.ctx = { store: store, instName: 'Configuración' };

  /** Visualización: selector del modo de visualización (siempre disponible). */
  const visualizacion = {
    render: (s) =>
      App.ui.crumbs(['Inicio', 'Configuración'], 'Visualización') +
      App.ui.pageHead('Visualización', 'Preferencias de visualización del sistema. Los cambios se guardan en este navegador.') +
      App.vistaModo.selector(s) +
      App.coloresGraficos.selector(s) +
      App.loginDiseno.selector(s) +
      App.seleccionVista.selector(s) +
      App.seleccionVelo.selector(s),
  };
  const VISTAS = { usuarios: App.usuarios, roles: App.roles, auditoria: App.auditoria, visualizacion: visualizacion };
  // Usuarios y Roles solo se ven con el permiso «Ver» de su submódulo en el rol del usuario.
  const permitida = (v) => (v === 'usuarios' || v === 'roles' ? App.access.can(v + '.v') : true);
  // ?vista= : enlace directo desde una notificación de Gestión Académica.
  const pedida = new URLSearchParams(window.location.search).get('vista');
  if (Object.keys(VISTAS).includes(pedida) && permitida(pedida)) store.set({ confView: pedida });
  else if (!permitida(store.get().confView)) store.set({ confView: Object.keys(VISTAS).find(permitida) });
  App.configVistas = { permitida };

  /** Vista permitida con los permisos vigentes; si no queda ninguna, se sale de Configuración. */
  const enVistaPermitida = (s) => App.access.canTab('Configuración') && permitida(s.confView);
  const salirDeVista = () => {
    if (!App.access.perfil()) return window.location.replace('index.html');
    if (!App.access.canTab('Configuración')) return window.location.replace('seleccion-institucion.html');
    return { confView: Object.keys(VISTAS).find(permitida) };
  };
  const revisarPermisos = App.access.vigilarPermisos(store, { permitido: enVistaPermitida, salir: salirDeVista });

  /* Persistencia: cada cambio de roles o usuarios se escribe en inlearning_roles / inlearning_usuarios. */
  let guardado = { roles: store.get().roles, usuarios: store.get().usuarios };
  store.subscribe((s) => {
    if (s.roles !== guardado.roles) App.db.guardarRoles(s.roles);
    if (s.usuarios !== guardado.usuarios || s.roles !== guardado.roles) App.db.guardarUsuarios(s.usuarios, s.roles);
    const cambio = s.roles !== guardado.roles || s.usuarios !== guardado.usuarios;
    guardado = { roles: s.roles, usuarios: s.usuarios };
    // Si se editó el rol (o la cuenta) de quien tiene la sesión, sus permisos se aplican al instante.
    if (cambio) revisarPermisos(false);
  });
  // Si otra pestaña cambia roles o usuarios, esta vista se actualiza con lo guardado.
  window.addEventListener('storage', (e) => {
    if (e.key !== App.db.KEYS.roles && e.key !== App.db.KEYS.usuarios) return;
    const roles = App.db.roles();
    const usuarios = App.db.usuarios(roles);
    guardado = { roles: roles, usuarios: usuarios };
    store.set({ roles: roles, usuarios: usuarios, nextRolId: App.db.siguienteId(roles), nextUsrId: App.db.siguienteId(usuarios) });
  });
  /** Usuarios, Roles y Auditoría se muestran igual en «Vista mejorada» y en «Propuesta UX». */
  const content = (s) => VISTAS[s.confView].render(s);

  function view(s) {
    const nav = App.responsive.vistaNav(s);
    return (
      '<div class="zg-app" data-key="app" data-theme="inlearning" data-flat="' + (s.flat ? '1' : '0') + '" data-sombras="' + (s.sombras ? '1' : '0') + '" data-colores="' + s.colores + '">' +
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
    App.access.aplicarUI(root);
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
