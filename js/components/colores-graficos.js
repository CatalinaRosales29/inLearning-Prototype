/**
 * Estilo de color de los gráficos y métricas.
 *   semaforo (por defecto) · Colores reales: en el Dashboard, todos los gráficos, KPI, porcentajes y
 *                            leyendas en verde (positivo), amarillo (requiere atención) y rojo (crítico),
 *                            según la regla de cada gráfico (js/modules/dashboard/dashboard.js › REGLA).
 *   marca                  · Colores por institución: gráficos, estados y métricas con la paleta de la
 *                            institución activa (niveles 50–700, la jerarquía de estados por intensidad).
 * Se aplica con data-colores en .zg-app; los roles --zg-* de css/base/themes.css resuelven el color.
 * Se guarda en localStorage y lo comparten Gestión Académica y Configuración general; si cambia
 * en otra pestaña, se aplica al instante.
 *
 *   App.coloresGraficos.inicial()   -> 'semaforo' | 'marca'
 *   App.coloresGraficos.selector(s) -> tarjeta de Configuración con las dos opciones
 *
 * En Angular: PreferenciasService.coloresGraficos + <app-colores-graficos-selector>.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;

  App.KEYS.colores = 'inlearning.ui.colores';

  const MODOS = [
    { id: 'semaforo', name: 'Colores reales (semáforo)', desc: 'Todos los gráficos del Dashboard en verde, amarillo y rojo: positivo, requiere atención o crítico.', badge: 'Por defecto' },
    { id: 'marca', name: 'Colores por institución', desc: 'Gráficos, estados y métricas con la paleta de la institución activa; los estados se distinguen por intensidad.' },
  ];

  const valido = (v) => (v === 'marca' ? 'marca' : 'semaforo');
  const inicial = () => valido(App.storage.get(App.KEYS.colores));
  const actual = (s) => valido(s.colores);

  /** Muestra de cada modo (data-colores local): los tres estados y el color de las métricas sin estado. */
  const muestra = (id) =>
    '<span class="cg-sw" data-colores="' + id + '" aria-hidden="true">' +
    '<span class="cg-sw__dot cg-sw__dot--ok"></span><span class="cg-sw__dot cg-sw__dot--warn"></span><span class="cg-sw__dot cg-sw__dot--ko"></span>' +
    '<span class="cg-sw__dot cg-sw__dot--metrica"></span></span>';

  function opcion(s, m) {
    const on = actual(s) === m.id;
    return (
      '<button type="button" role="radio" aria-checked="' + on + '" class="' + App.cx('vm-opt', on && 'is-on') + '" data-click="colores.set:' + m.id + '">' +
      App.ui.radio(on, 'vm-opt__radio') +
      '<span class="vm-opt__body"><span class="vm-opt__top"><span class="vm-opt__name">' + esc(m.name) + '</span>' +
      (m.badge ? '<span class="vm-opt__tag">' + esc(m.badge) + '</span>' : '') +
      (on ? '<span class="cfg-var__badge">En uso</span>' : '') + '</span>' +
      '<span class="vm-opt__desc">' + esc(m.desc) + '</span>' + muestra(m.id) + '</span></button>'
    );
  }

  function selector(s) {
    return (
      '<div class="cfg-card cfg-card--split vm-card"><div class="cfg-card__head"><div class="cfg-card__text">' +
      '<span class="cfg-card__label" id="cg-label">Colores de gráficos y métricas</span>' +
      '<span class="cfg-card__desc">Define cómo se pintan los gráficos, barras de estado y tarjetas KPI del Dashboard y de Retiros por aula.</span>' +
      '</div></div>' +
      '<div class="vm-opts" role="radiogroup" aria-labelledby="cg-label">' + MODOS.map((m) => opcion(s, m)).join('') + '</div></div>'
    );
  }

  App.actions.register({
    'colores.set': (ctx) => {
      const v = valido(ctx.arg);
      const store = App.ctx.store;
      if (actual(store.get()) === v) return;
      App.storage.set(App.KEYS.colores, v);
      store.set({ colores: v });
      App.feedback.show('success', MODOS.find((m) => m.id === v).name + ' aplicados');
    },
  });

  // Otra pestaña (o el otro sistema dentro del selector) cambió la preferencia: se aplica sin recargar.
  window.addEventListener('storage', (e) => {
    if (e.key !== App.KEYS.colores || !App.ctx || !App.ctx.store) return;
    App.ctx.store.set({ colores: valido(e.newValue) });
  });

  App.coloresGraficos = { MODOS, inicial, selector };
})();
