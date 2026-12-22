/**
 * Estado inicial de Gestión Académica (equivale al estado del componente raíz del diseño).
 * Las preferencias de interfaz se leen de localStorage con las mismas claves del diseño.
 * En Angular: un AppStateService / store (NgRx o signals) con este estado inicial.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});

  const K = App.KEYS;
  const ls = (key) => App.storage.get(key);

  /** Institución abierta: la resuelve App.access a partir de ?inst y del perfil. */
  function instParam() {
    return App.access.inst;
  }

  /** La institución abierta fija el tema. */
  function pickTheme() {
    const i = instParam();
    return i && i !== 'zegel' && App.data.instituciones.names[i] ? i : 'zegel';
  }

  function loadVariant() {
    const v = ls(K.formVariant);
    return App.data.permisos.VARIANTS.some((x) => x.id === v) ? v : 'asistente';
  }

  const pg = () => ({ page: 1, size: 10 });

  function initialState() {
    const nav = ls(K.navMode);
    return {
      // Datos
      promos: App.data.programacion.PROMOCIONES.map((p) => Object.assign({}, p)),
      nextId: 15,
      permisos: App.data.permisos.PERMISOS.map((p) => Object.assign({}, p)),
      nextPermId: App.data.permisos.NEXT_ID,
      // Navegación
      tab: 'Dashboard', view: 'promos', matItem: 'perm', mview: 'list',
      navQ: '', openGroup: undefined, collapsed: false, navOpen: false, tip: null, railTip: null,
      // Paginación
      pg: { perm: pg(), promos: pg(), secs: pg(), chStu: pg(), chRes: pg(), ra: pg() },
      // Permisos
      pTipo: 'Todos', pPeriodo: 'Todos', pSede: 'Todas', pSearch: '', pFiltOpen: false, wiz: null, delId: null, tabInd: null,
      formVariant: loadVariant(),
      // Programación
      fPeriodo: 'Todos', fProducto: 'Todos', fEstado: 'Todos', search: '',
      secPromo: 'Todas', horPromo: 1,
      modal: null, editId: null, form: null, formError: '',
      // Navbar / mensajes
      ...App.notificaciones.inicial(), userOpen: false, toast: null, toastOut: false, banner: null, psOpen: null,
      // Dashboard
      dashPeriodo: '2026-II', dashSede: App.access.sedes.length === 1 ? App.access.sedes[0] : 'Todas',
      // Preferencias de interfaz
      theme: pickTheme(),
      navMode: nav === 'p2' || nav === 'p3' ? nav : 'p1',
      flat: ls(K.flat) !== '0',
      sombras: ls(K.sombras) !== '0',
      vistaModo: App.vistaModo.inicial(),
      colores: App.coloresGraficos.inicial(),
    };
  }

  App.gestionState = { initialState, instParam };
})();
