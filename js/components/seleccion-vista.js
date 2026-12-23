/**
 * Estilo visual de la pantalla de bienvenida (seleccion-institucion.html).
 *   clasico    (por defecto) · Diseño actual: fotografía con velo oscuro y encabezado sobre la imagen.
 *   diagonal   · «Corte diagonal»: bloque azul corporativo con corte diagonal sobre la fotografía.
 *   panoramico · «Panorámico claro»: fondo azulado claro y fotografía en contenedor redondeado.
 * Solo cambia el aspecto (atributo data-vista de la pantalla): la estructura, el contenido y las tarjetas
 * no se tocan. Se guarda en localStorage y la pantalla de bienvenida lo aplica al instante (evento storage).
 *
 *   App.seleccionVista.inicial()   -> 'clasico' | 'diagonal' | 'panoramico'
 *   App.seleccionVista.selector(s) -> tarjeta de Configuración con las opciones
 *
 * En Angular: PreferenciasService.seleccionVista + <app-seleccion-vista-selector>.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;

  App.KEYS.seleccionVista = 'inlearning.ui.seleccionVista';

  const VISTAS = [
    { id: 'clasico', name: 'Clásico', desc: 'Fotografía con velo oscuro y encabezado sobre la imagen.', badge: 'Por defecto' },
    { id: 'diagonal', name: 'Corte diagonal', desc: 'Bloque azul corporativo con corte diagonal sobre la fotografía del edificio y textos en blanco.' },
    { id: 'panoramico', name: 'Panorámico claro', desc: 'Fondo blanco azulado, encabezado ligero y fotografía panorámica con esquinas redondeadas.' },
  ];

  const valida = (v) => (VISTAS.some((d) => d.id === v) ? v : 'clasico');
  const inicial = () => valida(App.storage.get(App.KEYS.seleccionVista));
  const actual = (s) => (s.seleccionVista ? valida(s.seleccionVista) : inicial());

  function opcion(s, d) {
    const on = actual(s) === d.id;
    return (
      '<button type="button" role="radio" aria-checked="' + on + '" class="' + App.cx('vm-opt', on && 'is-on') + '" data-click="seleccionVista.set:' + d.id + '">' +
      App.ui.radio(on, 'vm-opt__radio') +
      '<span class="vm-opt__body"><span class="vm-opt__top"><span class="vm-opt__name">' + esc(d.name) + '</span>' +
      (d.badge ? '<span class="vm-opt__tag">' + esc(d.badge) + '</span>' : '') +
      (on ? '<span class="cfg-var__badge">En uso</span>' : '') + '</span>' +
      '<span class="vm-opt__desc">' + esc(d.desc) + '</span></span></button>'
    );
  }

  function selector(s) {
    return (
      '<div class="cfg-card cfg-card--split vm-card"><div class="cfg-card__head"><div class="cfg-card__text">' +
      '<span class="cfg-card__label" id="sv-vista-label">Estilo visual de la pantalla de bienvenida</span>' +
      '<span class="cfg-card__desc">Cambia solo el aspecto de «Selecciona una institución»; la estructura y las tarjetas no cambian. Se aplica al instante si está abierta en otra pestaña.</span>' +
      '</div></div>' +
      '<div class="vm-opts sv-vistas" role="radiogroup" aria-labelledby="sv-vista-label">' + VISTAS.map((d) => opcion(s, d)).join('') + '</div></div>'
    );
  }

  App.actions.register({
    'seleccionVista.set': (ctx) => {
      const v = valida(ctx.arg);
      const store = App.ctx.store;
      if (actual(store.get()) === v) return;
      App.storage.set(App.KEYS.seleccionVista, v);
      store.set({ seleccionVista: v });
      App.feedback.show('success', 'Estilo «' + VISTAS.find((d) => d.id === v).name + '» aplicado a la bienvenida');
    },
  });

  App.seleccionVista = { VISTAS, inicial, selector };
})();
