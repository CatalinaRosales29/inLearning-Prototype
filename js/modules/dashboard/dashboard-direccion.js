/**
 * Dashboard de dirección: indicadores consolidados de los 4 institutos.
 * Misma portada, KPIs y tarjetas que el Dashboard de cada instituto (css/pages/dashboard.css).
 * En Angular: DireccionDashboardComponent (<app-kpi-card>, <app-bar-ranking>, <app-sparkline-card>, <app-alertas>).
 *
 * Estado propio: ddPeriodo, ddInst ('todos' | idat | zegel | ca | its), ddTabla (true: deserción como tabla), ddMenu.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const D = () => App.data.direccion;
  const store = () => App.ctx.store;
  const num = (n) => Number(n).toLocaleString('en-US');
  const dec = (n) => Number(n).toFixed(1);

  const enfoque = (s, id) => (s.ddInst === 'todos' || s.ddInst === id ? '' : ' is-dim');

  /* ---------------------------------------------------------------- */
  function encabezado(s) {
    const u = App.data.session.user;
    const ini = u.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
    return (
      '<header class="nb dd-top" data-key="navbar"><img class="dd-top__logo" src="assets/img/logo-inlearning.png" alt="inLearning Escuelas">' +
      '<div class="nb__fill"></div><div class="nb__actions">' +
      '<button type="button" class="nb__malla" aria-label="Volver a la malla" title="Volver a la malla" data-click="dd.back">' + App.icon('malla', 18) + '<span>Malla</span></button>' +
      '<span class="nb__sep" aria-hidden="true"></span>' +
      '<button type="button" class="' + App.cx('nb__user', 'dd-user', s.ddMenu && 'is-open') + '" aria-label="Menú de perfil de ' + esc(u.name) + '" aria-haspopup="menu" aria-expanded="' + !!s.ddMenu + '" data-click="dd.menu">' +
      '<span class="nb__avatar">' + esc(ini) + '</span>' +
      '<span class="dd-user__text"><span class="dd-user__name">' + esc(u.name) + '</span><span class="dd-user__role">' + esc(u.role) + '</span></span>' +
      App.icon('chevDown', 14, { stroke: 'var(--color-gray-600)', cls: 'nb__chev' }) + '</button></div>' +
      (s.ddMenu
        ? '<div class="nb__overlay" data-click="dd.menu"></div><div class="umenu" role="menu" aria-label="Perfil">' +
          '<div class="umenu__head"><span class="umenu__name">' + esc(u.name) + '</span><span class="umenu__role">' + esc(u.role) + '</span></div>' +
          App.when(App.access.canTab('Configuración'), '<button type="button" role="menuitem" class="umenu__item" data-click="dd.config">' + App.icon('gear', 17) + 'Configuración</button>') +
          '<div class="umenu__div"></div>' +
          '<button type="button" role="menuitem" class="umenu__item umenu__item--danger" data-click="dd.logout">' + App.icon('logout', 17) + 'Cerrar sesión</button></div>'
        : '') +
      '</header>'
    );
  }

  /** Isotipo del instituto en un badge de tamaño fijo; el nombre completo sale en el tooltip. */
  function badge(id, tip) {
    const t = tip ? ' data-tip="' + esc(D().nombre[id]) + '" data-enter="tip.show" data-focus="tip.show" data-leave="tip.hide" data-blur="tip.hide" tabindex="0" role="img" aria-label="' + esc(D().nombre[id]) + '"' : ' aria-hidden="true"';
    return '<span class="inst-badge inst-badge--' + id + '"' + t + '><span class="inst-badge__mark"></span></span>';
  }

  function portada(s) {
    const chev = App.icon('chevRight', 12, { sw: 2, stroke: 'var(--color-gray-300)' });
    return (
      '<div class="dash-hero" aria-hidden="true"><div class="dash-hero__img"></div><div class="dash-hero__veil"></div><div class="dash-hero__shade"></div></div>' +
      '<div class="dash-rel">' +
      '<div class="dash-crumbs"><button type="button" class="dd-crumb" data-click="dd.back">Malla</button>' + chev + '<span class="dash-crumbs__current">Dashboard de dirección</span></div>' +
      '<div class="dash-head"><div class="dash-head__text">' +
      '<h1 class="dash-title">Dashboard de dirección</h1>' +
      '<p class="dash-sub">Indicadores consolidados de los 4 institutos.</p></div>' +
      '<div class="dash-filters">' +
      '<label class="dash-period">Periodo<div class="dash-period__select">' +
      App.PSelect.render({ id: 'dd-periodo', value: s.ddPeriodo, options: App.PSelect.options(D().periodos.map((p) => p + '=' + p).join('|')), height: 42, onChange: 'dd.set:ddPeriodo' }) + '</div></label>' +
      '<label class="dash-period">Instituto<div class="dash-period__select dash-period__select--inst">' +
      App.PSelect.render({ id: 'dd-inst', value: s.ddInst, options: App.PSelect.options(D().institutos.map((i) => i[0] + '=' + i[1]).join('|')), height: 42, onChange: 'dd.set:ddInst' }) + '</div></label>' +
      '</div></div></div>'
    );
  }

  /* ---------------------------------------------------------------- */
  /** Variación junto a la cifra: flecha + valor, verde si es favorable y rojo si no (sin «vs.» ni chip). */
  function tendencia(k) {
    const v = (k.delta > 0 ? '+' : '') + dec(k.delta) + (k.unidad === 'pp' ? ' pp' : '%');
    const fav = (k.mejor === 'baja' ? -k.delta : k.delta) >= 0;
    const dice = (k.delta >= 0 ? 'Sube ' : 'Baja ') + dec(Math.abs(k.delta)) + (k.unidad === 'pp' ? ' pp' : ' %') + ' frente a ' + D().vs + (fav ? ' (favorable)' : ' (desfavorable)');
    return '<span class="' + App.cx('kpi__trend', fav ? 'is-up' : 'is-down') + '" role="img" title="' + dice + '" aria-label="' + dice + '">' +
      App.icon(k.delta >= 0 ? 'arrowUp' : 'arrowDown', 12, { sw: 2.2 }) + '<span aria-hidden="true">' + v + '</span></span>';
  }

  /** Deserción del mes junto a la cifra: rojo si supera la meta, verde si está bajo control. */
  function alertaDesercion(k) {
    const fav = k.desercion <= k.meta;
    const dice = 'Deserción del mes: ' + dec(k.desercion) + ' % (meta máxima ' + dec(k.meta) + ' %): ' + (fav ? 'bajo control' : 'requiere atención');
    return '<span class="' + App.cx('kpi__trend', fav ? 'is-up' : 'is-down') + '" role="img" title="' + dice + '" aria-label="' + dice + '"><span aria-hidden="true">' + dec(k.desercion) + '% deserción</span></span>';
  }

  /** Pila de los 4 institutos: indica que la cifra es el consolidado de todos. */
  function pilaInstitutos() {
    return '<span class="dd-stack" role="group" aria-label="Consolidado de IDAT, Zegel IPAE, Corriente Alterna e ITS">' +
      Object.keys(D().nombre).map((id) => badge(id, true)).join('') + '</span>';
  }

  function kpis() {
    return (
      '<div class="kpis-wrap"><div class="kpis">' +
      D().kpis.map((k, i) =>
        '<div class="kpi"><div class="kpi__glow" aria-hidden="true"></div><div class="kpi__dots" aria-hidden="true"></div>' +
        '<div class="kpi__head"><span class="kpi__icon" aria-hidden="true">' + App.icon(k.icon, 20) + '</span>' + (i === 0 ? pilaInstitutos() : '') + '</div>' +
        '<div class="kpi__body"><span class="kpi__line"><span class="kpi__value">' + esc(k.value) + '</span>' + (k.delta != null ? tendencia(k) : k.desercion != null ? alertaDesercion(k) : '') + '</span>' +
        '<span class="kpi__label">' + esc(k.label) + '</span></div></div>'
      ).join('') +
      '</div></div>'
    );
  }

  /* ---------------------------------------------------------------- */
  function head(titulo, sub, right) {
    return '<div class="dcard__head"><div class="dcard__titles"><h2 class="dcard__title">' + esc(titulo) + '</h2>' +
      '<span class="dcard__sub">' + esc(sub) + '</span></div>' + (right || '') + '</div>';
  }

  /** Eje: marcas cada «paso», con un tope que deja aire a la etiqueta de la barra más larga. */
  function eje(max, paso) {
    const top = Math.ceil((max * 1.15) / paso) * paso;
    const ticks = [];
    for (let t = 0; t <= top; t += paso) ticks.push(t);
    return { top: top, ticks: ticks };
  }

  function ranking(s, titulo, sub, filas, fmt, fmtEje, tope, detalle) {
    const max = Math.max.apply(null, filas.map((f) => f[1]));
    const e = eje(max, tope);
    const lider = filas.reduce((a, f) => (f[1] > a[1] ? f : a));
    return (
      '<section class="dcard dcard--fill" aria-label="' + esc(titulo) + '">' + head(titulo, sub) +
      '<div class="' + App.cx('rank', 'run-' + (s.ddRun % 2 ? 'b' : 'a')) + '"><div class="rank__grid" aria-hidden="true">' + e.ticks.map((t) => '<span class="rank__line" style="left:' + (t / e.top) * 100 + '%"></span>').join('') + '</div>' +
      filas.map((f, i) =>
        '<div class="' + App.cx('rank__row', enfoque(s, f[0]).trim(), f === lider && 'is-top') + '" style="--i:' + i + '" tabindex="0"><span class="rank__name">' + badge(f[0]) + '<span class="rank__label">' + esc(D().nombre[f[0]]) + '</span></span>' +
        '<span class="rank__track"><span class="rank__bar" style="width:' + (f[1] / e.top) * 100 + '%;--c:' + D().color[f[0]] + '"></span>' +
        '<span class="rank__val" style="left:' + (f[1] / e.top) * 100 + '%">' + fmt(f[1]) + '</span>' +
        '<span class="chart-tip rank__tip" role="tooltip" style="left:' + (f[1] / e.top) * 50 + '%"><span class="chart-tip__title chart-tip__row"><span class="chart-tip__dot" style="background:' + D().color[f[0]] + '"></span>' + esc(D().nombre[f[0]]) + '</span>' +
        detalle(f).map((t) => '<span class="chart-tip__row">' + t + '</span>').join('') + '</span></span></div>'
      ).join('') +
      '<div class="rank__axis" aria-hidden="true"><span class="rank__axis-gap"></span><span class="rank__axis-ticks">' +
      e.ticks.map((t) => '<span style="left:' + (t / e.top) * 100 + '%">' + fmtEje(t) + '</span>').join('') + '</span></div></div></section>'
    );
  }

  /* ---------------------------------------------------------------- */
  const GY = (v) => 100 - ((v - 4) / 5) * 100; // eje 4 %–9 % → posición vertical (% del alto)
  const PX = (i, n) => (i / (n - 1)) * 100;        // mes → posición horizontal (% del ancho)

  /** Evolución Jun–Nov con línea de referencia, animación de entrada y detalle de cada mes al pasar el cursor. */
  function spark(id, serie) {
    const n = serie.length;
    const linea = serie.map((v, i) => (i ? 'L' : 'M') + PX(i, n).toFixed(2) + ' ' + GY(v).toFixed(2)).join(' ');
    const meses = D().mesesDesercion;
    return (
      '<div class="spark" style="--c:' + D().color[id] + '"><div class="spark__plot">' +
      '<svg class="spark__svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
      '<path class="spark__area" d="' + linea + ' L100 100 L0 100 Z"/><path class="spark__line" d="' + linea + '"/></svg>' +
      serie.map((v, i) => {
        const txt = D().mesesLargos[i] + ': ' + dec(v) + '%';
        return '<span class="spark__hit" tabindex="0" role="img" aria-label="' + esc(txt) + '" style="left:' + PX(i, n) + '%">' +
          '<span class="' + App.cx('spark__pt', i === n - 1 && 'is-now') + '" style="top:' + GY(v) + '%"></span>' +
          '<span class="' + App.cx('chart-tip spark__tip', i === 0 && 'is-first', i === n - 1 && 'is-last') + '" role="tooltip"><span class="chart-tip__title chart-tip__row"><span class="chart-tip__dot" style="background:' + D().color[id] + '"></span>' + esc(D().mesesLargos[i]) + '</span>' +
          '<span class="chart-tip__row">Deserción: <strong>' + dec(v) + '%</strong></span></span></span>';
      }).join('') + '</div>' +
      '<div class="spark__months" aria-hidden="true">' + meses.map((m, i) => '<span style="left:' + PX(i, n) + '%">' + m + '</span>').join('') + '</div></div>'
    );
  }

  function desercionCards(s) {
    return (
      '<div class="dd-des">' +
      Object.keys(D().desercion).map((id) => {
        const sr = D().desercion[id];
        const delta = sr[sr.length - 1] - sr[0]; // pp frente a junio; bajar la deserción es favorable
        const fav = delta <= 0;
        const sig = delta > 0 ? '+' : delta < 0 ? '-' : '';
        return '<article class="' + App.cx('dcard dd-des__card', enfoque(s, id).trim()) + '"><h3 class="dd-des__name">' + badge(id) + '<span>' + esc(D().nombre[id]) + '</span></h3>' +
          '<div class="dd-des__data"><div class="dd-des__main"><strong class="dd-des__val">' + dec(sr[sr.length - 1]) + '%</strong><span class="dd-des__when">en nov.</span></div>' +
          '<div class="' + App.cx('dd-delta', fav ? 'is-ok' : 'is-ko') + '"><span class="dd-delta__v">' + App.icon(delta <= 0 ? 'arrowDown' : 'arrowUp', 13, { sw: 2.2 }) + sig + dec(Math.abs(delta)) + ' pp</span>' +
          '<span class="dd-delta__vs">vs. ' + esc(D().mesesDesercion[0]) + '</span></div></div>' +
          spark(id, sr) + '</article>';
      }).join('') + '</div>'
    );
  }

  function desercionTabla(s) {
    return (
      '<div class="dcard dd-tbl-card"><div class="tbl-scroll"><table class="dd-tbl"><thead><tr><th>Instituto</th>' +
      D().mesesDesercion.map((m) => '<th class="is-num">' + m + '</th>').join('') + '<th class="is-num">Variación</th></tr></thead><tbody>' +
      Object.keys(D().desercion).map((id) => {
        const sr = D().desercion[id];
        const delta = sr[0] - sr[sr.length - 1];
        return '<tr class="' + enfoque(s, id).trim() + '"><th scope="row"><span class="dd-tbl__name">' + badge(id) + esc(D().nombre[id]) + '</span>' + '</th>' +
          sr.map((v) => '<td class="is-num">' + dec(v) + '%</td>').join('') +
          '<td class="is-num"><span class="' + App.cx('dd-pill', delta >= 0 ? 'dd-pill--ok' : 'dd-pill--ko') + '">' + App.icon(delta >= 0 ? 'arrowDown' : 'arrowUp', 11, { sw: 2.4 }) + dec(Math.abs(delta)) + ' pp</span></td></tr>';
      }).join('') + '</tbody></table></div></div>'
    );
  }

  function desercion(s) {
    return (
      '<section class="dd-sec" id="dd-desercion" aria-label="Deserción mensual"><div class="dd-sec__head"><div class="dcard__titles"><h2 class="dd-sec__title">Deserción mensual</h2>' +
      '<span class="dcard__sub">% de estudiantes que dejan de asistir · últimos 6 meses</span></div>' +
      '<button type="button" class="btn btn--medium btn--secondary dd-sec__btn" aria-pressed="' + !!s.ddTabla + '" data-click="dd.tabla">' +
      App.icon(s.ddTabla ? 'chart' : 'filter', 16) + (s.ddTabla ? 'Ver como gráficos' : 'Ver como tabla') + '</button></div>' +
      (s.ddTabla ? desercionTabla(s) : desercionCards(s)) + '</section>'
    );
  }

  const URGENCIA = { ko: 0, warn: 1, ok: 2 };
  const VISIBLES = 3; // la primera fila: las 3 alertas más críticas

  function alertaCard(a, i) {
    const quien = a.inst === 'todos'
      ? '<span class="dd-stack" aria-hidden="true">' + Object.keys(D().nombre).map((id) => badge(id)).join('') + '</span><span class="dd-alert__inst">4 institutos</span>'
      : badge(a.inst) + '<span class="dd-alert__inst">' + esc(D().nombre[a.inst]) + '</span>';
    return (
      '<article class="' + App.cx('dd-alert', 'dd-alert--' + a.tono) + '">' +
      '<div class="dd-alert__body"><div class="dd-alert__head"><span class="dd-alert__who">' + quien + '</span>' +
      '<span class="' + App.cx('dd-pill', 'dd-pill--' + a.tono) + '">' + esc(a.etiqueta) + '</span></div>' +
      '<h3 class="dd-alert__title">' + esc(a.titulo) + '</h3><p class="dd-alert__desc">' + esc(a.texto) + '</p></div>' +
      '<button type="button" class="dd-alert__action" data-click="dd.alerta:' + i + '"><span>' + esc(a.accion) + '</span>' + App.icon('arrowRight', 16, { sw: 2 }) + '</button></article>'
    );
  }

  function alertas(s) {
    const lista = D().alertas.map((a, i) => ({ a: a, i: i })).sort((x, y) => URGENCIA[x.a.tono] - URGENCIA[y.a.tono] || x.i - y.i);
    const extra = lista.slice(VISIBLES);
    return (
      '<section class="dd-alertas" aria-label="Alertas"><div class="dd-alertas__head"><div class="dcard__titles"><h2 class="dd-sec__title">Alertas</h2>' +
      '<span class="dcard__sub">Priorizadas por impacto institucional</span></div>' +
      (extra.length
        ? '<button type="button" class="btn btn--medium btn--secondary dd-alertas__more-btn' + (s.ddAlertas ? ' is-open' : '') + '" aria-expanded="' + !!s.ddAlertas + '" aria-controls="dd-alertas-extra" data-click="dd.alertas">' +
          (s.ddAlertas ? 'Ver menos' : 'Ver más (' + lista.length + ')') + App.icon('chevDown', 14, { sw: 2.2, cls: 'dd-alertas__chev' }) + '</button>'
        : '') + '</div>' +
      '<div class="dd-alertas__grid">' + lista.slice(0, VISIBLES).map((x) => alertaCard(x.a, x.i)).join('') + '</div>' +
      (extra.length
        ? '<div class="' + App.cx('dd-alertas__extra', s.ddAlertas && 'is-open') + '" id="dd-alertas-extra"><div class="dd-alertas__extra-in"><div class="dd-alertas__grid">' +
          extra.map((x) => alertaCard(x.a, x.i)).join('') + '</div></div></div>'
        : '') +
      '</section>'
    );
  }

  /* ---------------------------------------------------------------- */
  function render(s) {
    return (
      encabezado(s) +
      '<main class="dd" data-key="direccion">' + portada(s) +
      '<div class="dd-body">' + kpis() +
      '<div class="dd-bento">' +
      ranking(s, 'Estudiantes matriculados', 'por instituto', D().matriculados, num, (t) => (t >= 1000 ? t / 1000 + 'K' : String(t)), 5000,
        (f) => ['Total matriculados: <strong>' + num(f[1]) + '</strong>', dec((f[1] / D().matriculados.reduce((a, x) => a + x[1], 0)) * 100) + ' % del total consolidado']) +
      ranking(s, 'Morosidad', '% de cuotas vencidas', D().morosidad, (v) => dec(v) + '%', (t) => String(t), 5,
        (f) => ['Morosidad: <strong>' + dec(f[1]) + '%</strong>', 'de cuotas vencidas']) +
      '</div>' + desercion(s) + alertas(s) + '</div></main>'
    );
  }

  /* ---------------------------------------------------------------- */
  const enMalla = () => window.parent !== window;
  App.actions.register({
    // Cada cambio de filtro alterna la animación (a/b) para que las barras vuelvan a crecer.
    'dd.set': (ctx) => store().set({ [ctx.arg]: ctx.value, ddRun: store().get().ddRun + 1 }),
    'dd.alertas': () => store().set({ ddAlertas: !store().get().ddAlertas }),
    // Pie de la alerta: enfoca el instituto afectado o lleva a la sección indicada.
    'dd.alerta': (ctx) => {
      const a = D().alertas[Number(ctx.arg)];
      if (a.ir) {
        const el = document.getElementById(a.ir);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        store().set({ ddInst: a.inst, ddRun: store().get().ddRun + 1 });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    'dd.tabla': () => store().set({ ddTabla: !store().get().ddTabla }),
    'dd.menu': () => store().set({ ddMenu: !store().get().ddMenu }),
    'dd.back': () => {
      if (enMalla()) window.parent.postMessage({ type: 'inl-back' }, '*');
      else window.location.href = 'seleccion-institucion.html';
    },
    'dd.config': () => { window.location.href = 'configuracion.html'; },
    'dd.logout': () => {
      App.access.logout();
      if (enMalla()) window.parent.postMessage({ type: 'inl-logout' }, '*');
      else window.location.href = 'index.html';
    },
  });

  App.direccion = { render };
})();
