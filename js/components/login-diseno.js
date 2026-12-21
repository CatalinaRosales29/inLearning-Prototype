/**
 * Diseño de la pantalla de inicio de sesión (index.html).
 *   d1 (por defecto) · Diseño 1: panel naranja con el campus y las instituciones.
 *   d2               · Diseño 2: contenedor blanco sobre fondo crema, carrusel institucional y logos al pie.
 *   d3               · Diseño 3: el Diseño 2 a pantalla completa, de borde a borde.
 * Se guarda en localStorage; el login lo aplica al cargar y, si está abierto en otra pestaña,
 * cambia al instante (evento storage) sin recargar. Reutiliza las tarjetas de opción de vista-modo (vm-opt).
 *
 *   App.loginDiseno.inicial()   -> 'd1' | 'd2' | 'd3'
 *   App.loginDiseno.selector(s) -> tarjeta de Configuración con las dos opciones
 *
 * En Angular: PreferenciasService.loginDiseno + <app-login-diseno-selector>.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;

  App.KEYS.loginDiseno = 'inlearning.ui.loginDiseno';

  const DISENOS = [
    { id: 'd1', n: '1', name: 'Diseño 1', desc: 'Panel naranja con la foto del campus, las marcas del grupo y las instituciones.', badge: 'Por defecto' },
    { id: 'd2', n: '2', name: 'Diseño 2', desc: 'Contenedor blanco sobre fondo crema, carrusel institucional y logos de las escuelas al pie.' },
    { id: 'd3', n: '3', name: 'Diseño 3', desc: 'Pantalla dividida de borde a borde: foto institucional a la izquierda y formulario a la derecha.' },
  ];

  const valido = (v) => (DISENOS.some((d) => d.id === v) ? v : 'd1');
  const inicial = () => valido(App.storage.get(App.KEYS.loginDiseno));
  const actual = (s) => s.loginDiseno || inicial();

  function opcion(s, d) {
    const on = actual(s) === d.id;
    return (
      '<div class="ld-opt">' +
      '<button type="button" role="radio" aria-checked="' + on + '" class="' + App.cx('vm-opt', on && 'is-on') + '" data-click="loginDiseno.set:' + d.id + '">' +
      App.ui.radio(on, 'vm-opt__radio') +
      '<span class="vm-opt__body"><span class="vm-opt__top"><span class="vm-opt__name">' + esc(d.name) + '</span>' +
      (d.badge ? '<span class="vm-opt__tag">' + esc(d.badge) + '</span>' : '') +
      (on ? '<span class="cfg-var__badge">En uso</span>' : '') + '</span>' +
      '<span class="vm-opt__desc">' + esc(d.desc) + '</span></span></button>' +
      '<a class="ld-ver" href="index.html?diseno=' + d.n + '" target="_blank" rel="noopener">Ver ' + esc(d.name) + ' ' + App.icon('arrowUpRight', 14) + '</a>' +
      '</div>'
    );
  }

  function selector(s) {
    return (
      '<div class="cfg-card cfg-card--split vm-card"><div class="cfg-card__head"><div class="cfg-card__text">' +
      '<span class="cfg-card__label" id="ld-label">Diseño del inicio de sesión</span>' +
      '<span class="cfg-card__desc">Elige la propuesta de la pantalla de inicio de sesión. Si el login está abierto en otra pestaña, cambia al instante.</span>' +
      '</div></div>' +
      '<div class="vm-opts ld-opts" role="radiogroup" aria-labelledby="ld-label">' + DISENOS.map((d) => opcion(s, d)).join('') + '</div></div>'
    );
  }

  App.actions.register({
    'loginDiseno.set': (ctx) => {
      const v = valido(ctx.arg);
      const store = App.ctx.store;
      if (actual(store.get()) === v) return;
      App.storage.set(App.KEYS.loginDiseno, v);
      store.set({ loginDiseno: v });
      App.feedback.show('success', DISENOS.find((d) => d.id === v).name + ' aplicado al inicio de sesión');
    },
  });

  App.loginDiseno = { DISENOS, inicial, selector };
})();
