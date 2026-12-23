/**
 * Configuración › Formularios: estilo de color, estilo de contenedores, navegación
 * y variante del formulario de permisos («Volver a la malla» está fijo en el navbar como «Malla»).
 * Cada preferencia se guarda en localStorage (como en el diseño).
 * En Angular: ConfiguracionComponent + PreferenciasService.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const store = () => App.ctx.store;

  const K = App.KEYS;
  const save = (key, v) => App.storage.set(key, v);

  /** Definición de cada preferencia: [id, etiqueta, descripción, opciones, valor(s), acción]. */
  const PREFS = [
    ['color-ui', 'Estilo de color', 'Colores sólidos y planos, o la versión con degradados y luces. La paleta es la misma en ambos.', 'flat=Colores sólidos|grad=Con degradados', (s) => (s.flat ? 'flat' : 'grad'), 'cfg.color'],
    ['cont-ui', 'Estilo de contenedores', 'Aplica o quita la sombra en las tarjetas, paneles y tablas de todas las vistas del sistema.', 'con=Con sombras|sin=Sin sombras', (s) => (s.sombras ? 'con' : 'sin'), 'cfg.sombras'],
    ['nav-ui', 'Navegación', 'Propuesta 1: módulos en la barra superior. Propuesta 2: módulos en una barra de íconos a la izquierda que controla el menú lateral. Menú lateral único: todos los módulos y sus opciones en el mismo menú lateral.', 'p1=Propuesta 1|p2=Propuesta 2|p3=Menú lateral único', (s) => s.navMode, 'cfg.nav'],
  ];

  function prefCard(s, p) {
    return (
      '<div class="cfg-card"><div class="cfg-card__text">' +
      '<label for="' + p[0] + '" class="cfg-card__label">' + esc(p[1]) + '</label>' +
      '<span class="cfg-card__desc">' + esc(p[2]) + '</span></div>' +
      '<div class="cfg-card__ctrl">' +
      App.PSelect.render({ id: 'cfg-' + p[0], inputId: p[0], value: p[4](s), options: App.PSelect.options(p[3]), height: 44, onChange: p[5] }) +
      '</div></div>'
    );
  }

  function variantCard(s, v, i) {
    const on = s.formVariant === v.id;
    return (
      '<button type="button" class="' + App.cx('cfg-var', on && 'is-on') + '" data-click="cfg.variant:' + v.id + '">' +
      '<span class="cfg-var__top"><span class="cfg-var__num">' + (i + 1) + '</span>' +
      '<span class="cfg-var__name">' + esc(v.name) + '</span>' +
      (on ? '<span class="cfg-var__badge">En uso</span>' : '') + '</span>' +
      '<span class="cfg-var__desc">' + esc(v.desc) + '</span>' +
      '<span class="cfg-var__adv"><strong>Ventaja:</strong> ' + esc(v.ventaja) + '</span></button>'
    );
  }

  function render(s) {
    const V = App.data.permisos.VARIANTS;
    return (
      App.ui.crumbs(['Inicio', 'Configuración'], 'Formularios') +
      App.ui.pageHead('Formularios', 'Preferencias de los formularios. Los cambios se guardan en este navegador.') +
      App.vistaModo.selector(s) +
      App.coloresGraficos.selector(s) +
      App.loginDiseno.selector(s) +
      App.seleccionVista.selector(s) +
      App.seleccionVelo.selector(s) +
      PREFS.map((p) => prefCard(s, p)).join('') +
      '<div class="cfg-card cfg-card--split"><div class="cfg-card__head"><div class="cfg-card__text">' +
      '<span class="cfg-card__label">Diseño del formulario de permisos</span>' +
      '<span class="cfg-card__desc">Define cómo se abre “Nuevo permiso de matrícula” en la Propuesta UX. Se aplica al instante.</span></div>' +
      '<div class="cfg-card__actions"><div class="cfg-card__ctrl">' +
      App.PSelect.render({ id: 'cfg-variant', value: s.formVariant, options: V.map((v, i) => ({ value: v.id, label: (i + 1) + '. ' + v.name })), height: 44, onChange: 'cfg.variant' }) +
      '</div>' +
      (App.vistaModo.esUX(s)
        ? '<button type="button" class="cfg-try" data-click="permForm.new">Probar ahora</button>'
        : '<button type="button" class="cfg-try" disabled aria-disabled="true" title="Disponible con el modo Propuesta UX">Probar ahora</button>') +
      '</div></div>' +
      '<div class="cfg-variants">' + V.map((v, i) => variantCard(s, v, i)).join('') + '</div></div>'
    );
  }

  const ok = (text) => App.feedback.show('success', text);

  App.actions.register({
    'cfg.color': (ctx) => {
      const v = ctx.value === 'flat';
      save(K.flat, v ? '1' : '0');
      store().set({ flat: v });
      ok(v ? 'Colores sólidos aplicados' : 'Degradados aplicados');
    },
    'cfg.sombras': (ctx) => {
      const v = ctx.value === 'con';
      save(K.sombras, v ? '1' : '0');
      store().set({ sombras: v });
      ok(v ? 'Contenedores con sombras' : 'Contenedores sin sombras');
    },
    'cfg.nav': (ctx) => {
      const v = ctx.value;
      save(K.navMode, v);
      store().set({ navMode: v });
      ok(v === 'p3' ? 'Menú lateral único aplicado' : v === 'p2' ? 'Navegación Propuesta 2 aplicada' : 'Navegación Propuesta 1 aplicada');
    },
    'cfg.variant': (ctx) => {
      const v = ctx.value || ctx.arg;
      save(K.formVariant, v);
      store().set({ formVariant: v, wiz: null, mview: 'list' });
      ok('Diseño del formulario actualizado');
    },
  });

  App.configuracion = { render };
})();
