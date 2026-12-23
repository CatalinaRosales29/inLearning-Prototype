/**
 * Dashboard (Inicio). En Angular: DashboardComponent con subcomponentes por tarjeta
 * (<app-kpi-card>, <app-ingresos-chart>, <app-embudo>, <app-estado-pagos>, …).
 *
 * Estado propio: dashSede, dashPeriodo, dIncCmp, dIncHov, dPagSede, dPagHov, dDeuSede,
 *                dSedeCar, dSedeHov, dProdMod, dEmb, dTodos (listado completo abierto: 'deu' | 'prod').
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const D = () => App.data.dashboard;
  const store = () => App.ctx.store;
  const num = (n) => Number(n).toLocaleString('en-US');

  const C1 = 'var(--zg-c1)';
  /** Estado de pagos: roles --zg-st-* (css/base/themes.css): semáforo, o tonos de la institución en modo marca. */
  const PAGO = { pagado: 'var(--zg-st-ok)', pendiente: 'var(--zg-st-warn)', vencido: 'var(--zg-st-ko)' };

  /*
   * Semáforo del Dashboard (Configuración › Colores de gráficos y métricas › Colores reales).
   * Cada barra, anillo, puntito y porcentaje lleva la clase sem--ok | sem--warn | sem--ko según su regla;
   * dashboard.css solo la pinta con data-colores="semaforo". En modo marca la clase no tiene efecto y
   * cada gráfico conserva el color de la institución (fallback de var(--sem-c, …)).
   *   tono(x, ok, warn): verde si x ≥ ok · amarillo si x ≥ warn · rojo si es menor.
   */
  const tono = (x, ok, warn) => 'sem--' + (x >= ok ? 'ok' : x >= warn ? 'warn' : 'ko');
  /** Volúmenes sin meta (productos, sedes): frente al promedio del grupo (≥ 100 % · ≥ 50 % · menos). */
  const tonoProm = (v, prom) => tono(prom ? v / prom : 1, 1, 0.5);
  const promedio = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  /** Reglas por gráfico. */
  const REGLA = {
    ingresos: (v26, v25) => tono(v25 ? v26 / v25 - 1 : 0, 0, -0.05), // vs mismo mes 2025: crece · cae hasta 5 % · cae más
    etapa: (conv) => tono(conv, 0.7, 0.4),   // embudo: paso de una etapa a la siguiente
    conversion: (c) => tono(c, 0.3, 0.15),   // embudo: del lead a la matrícula
    pagado: (p) => tono(p, 0.9, 0.75),       // estado de pagos: % pagado del mes
    llenado: (p) => tono(p, 0.9, 0.75),      // promociones por llenarse: matriculados / capacidad
  };
  /** Color de un trazo o fondo en línea: semáforo si aplica; si no, el color de la institución. */
  const semColor = (marca) => 'var(--sem-c, ' + marca + ')';
  /** Estado → tono del badge (ok · warn · ko) e ícono outline. */
  const ESTADO = { pagado: ['ok', 'okCircle'], pendiente: ['warn', 'clock'], vencido: ['ko', 'errCircle'] };
  /** Íconos de filas y leyendas: siempre gris neutro; el color lo lleva el puntito del badge. */
  const rowIc = (name, size) => App.icon(name, size || 16, { stroke: 'var(--zg-row-ic)', cls: 'st-ic' });
  const estadoIc = (k, size) => rowIc(ESTADO[k][1], size);
  /** Badge suave con puntito: tono de estado (ok/warn/ko) o, sin tono, puntito con el color de la serie. */
  const badge = (text, tonoBadge, color, sem) =>
    '<span class="' + App.cx('st-badge', tonoBadge && 'st-badge--' + tonoBadge) + '">' + (tonoBadge ? '' : '<span class="' + App.cx('st-badge__dot', sem) + '" aria-hidden="true"' +
    (color ? ' style="background:' + (sem ? semColor(color) : color) + '"' : '') + '></span>') + text + '</span>';
  const badgeEstado = (k, text) => badge(text, ESTADO[k][0]);
  /**
   * Estudiantes por modalidad: ícono de cada fila (en gris; el color de la serie va en el badge).
   * Modalidad es una categoría, no un estado: cada una tiene su color fijo (--zg-mod-1/2/3, themes.css),
   * distinto en los dos modos (semáforo: verde · amarillo · azul; institución: tres tonos de su escala).
   */
  const MOD_IC = ['building', 'calendar', 'laptop'];
  const money = (n) => 'S/ ' + num(Math.round(n));
  const kfmt = (n) => (n >= 1000 ? 'S/ ' + (n / 1000).toFixed(2) + 'M' : 'S/ ' + Math.round(n) + 'k');

  /** Sedes que abarca el filtro general: la elegida o todas las autorizadas. */
  const sedesSel = (s) => (s.dashSede === 'Todas' ? App.access.sedes : [s.dashSede]);
  const resumen = (sedes) => D().resumen(App.access.inst, sedes);
  /** «Todas» + sedes autorizadas; con una sola sede asignada no existe «Todas». */
  const sedeOpts = (sedes, todas) => App.PSelect.options(sedes.length > 1 ? 'Todas=' + (todas || 'Todas las sedes') : '', sedes);
  /** Filtro de sede propio de una tarjeta, siempre dentro del filtro general. */
  function sedeTarjeta(s, key) {
    const base = sedesSel(s);
    const v = base.length === 1 ? base[0] : base.includes(s[key]) ? s[key] : 'Todas';
    return { value: v, opts: sedeOpts(base), sedes: v === 'Todas' ? base : [v] };
  }
  /** Tope del eje: primer valor «redondo» que cubre el máximo. */
  function tope(max) {
    const p = Math.pow(10, Math.floor(Math.log10(max || 1)));
    return [1, 1.2, 1.6, 2, 2.4, 3.2, 4, 5, 6, 8, 10].map((x) => x * p).find((x) => x >= max);
  }

  function card(cls, html) {
    return '<div class="' + App.cx('dcard', cls) + '">' + html + '</div>';
  }
  function head(title, sub, right, cls) {
    return (
      '<div class="' + App.cx('dcard__head', cls) + '"><div class="dcard__titles"><h2 class="dcard__title">' + esc(title) + '</h2>' +
      '<span class="dcard__sub">' + esc(sub) + '</span></div>' + (right || '') + '</div>'
    );
  }
  function select(id, w, value, opts, action) {
    return '<div class="dcard__select dcard__select--' + w + '">' +
      App.PSelect.render({ id: id, value: value, options: typeof opts === 'string' ? App.PSelect.options(opts) : opts, height: 34, onChange: action }) + '</div>';
  }

  /* --------------------------------------------------------------- */
  function hero(s) {
    const chev = App.icon('chevRight', 12, { sw: 2, stroke: 'var(--color-gray-300)' });
    return (
      '<div class="dash-hero" aria-hidden="true"><div class="dash-hero__img"></div><div class="dash-hero__veil"></div><div class="dash-hero__shade"></div></div>' +
      '<div class="dash-rel">' +
      '<div class="dash-crumbs"><span>Inicio</span>' + chev + '<span>Dashboard</span>' + chev + '<span class="dash-crumbs__current">Resumen del instituto</span></div>' +
      '<div class="dash-head"><div class="dash-head__text">' +
      '<h1 class="dash-title">Bienvenid@ a ' + esc(App.ctx.instShort) + '</h1>' +
      '<p class="dash-sub">Matrícula, recaudación y ocupación de ' + esc(App.ctx.instName) + '.</p></div>' +
      '<div class="dash-filters"><label class="dash-period">Sede<div class="dash-period__select">' +
      App.PSelect.render({ id: 'dash-sede', value: s.dashSede, options: sedeOpts(App.access.sedes, 'Todas'), height: 42, onChange: 'dash.sede' }) +
      '</div></label>' +
      '<label class="dash-period">Periodo<div class="dash-period__select">' +
      App.PSelect.render({ id: 'dash-periodo', value: s.dashPeriodo, options: App.PSelect.options('2026-II=2026-II|2026-I=2026-I|2025-II=2025-II'), height: 42, onChange: 'dash.set:dashPeriodo' }) +
      '</div></label></div></div></div>'
    );
  }

  /**
   * Recaudación: variación frente al periodo anterior. Periodo II = Jul–Dic, periodo I = Ene–Jun
   * (ingresos mensuales del año, por las sedes del filtro).
   */
  function variacionRecaudacion(r) {
    const suma = (a) => a.reduce((x, y) => x + y, 0);
    const act = suma(r.ingresos2026.slice(6));
    const ant = suma(r.ingresos2026.slice(0, 6));
    return ant ? (act / ant - 1) * 100 : 0;
  }
  /** Variación (%) de un KPI frente al periodo anterior. */
  function variacionKpi(k, i, r) {
    if (k.money) return variacionRecaudacion(r);
    const ant = r.kpisPrev[i];
    return ant ? (r.kpis[i] / ant - 1) * 100 : 0;
  }
  /**
   * Tendencia junto al número. Flecha y color responden al significado del indicador (k.mejor),
   * no al signo: ↑ verde si es favorable, ↓ rojo si es desfavorable (p. ej. bajan los preinscritos
   * pendientes → ↑ verde). Siempre verde/rojo semántico, en los dos modos de color.
   */
  function tendencia(k, delta) {
    const v = Math.abs(delta).toFixed(1).replace(/\.0$/, '');
    const fav = (k.mejor === 'baja' ? -delta : delta) >= 0;
    const dice = (delta >= 0 ? 'Sube ' : 'Baja ') + v + ' % frente al periodo anterior (' + (fav ? 'favorable' : 'desfavorable') + ')';
    return '<span class="' + App.cx('kpi__trend', fav ? 'is-up' : 'is-down') + '" role="img" title="' + dice + '" aria-label="' + dice + '">' +
      App.icon(fav ? 'arrowUp' : 'arrowDown', 12, { sw: 2.2 }) + '<span aria-hidden="true">' + v + '%</span></span>';
  }

  function kpis(r) {
    return (
      '<div class="kpis-wrap"><div class="kpis">' +
      D().kpis.map((k, i) => {
        const delta = variacionKpi(k, i, r);
        // Tono del semáforo de la tarjeta: según la mejora (favorable · desfavorable hasta 5 % · más)
        const sem = tono((k.mejor === 'baja' ? -delta : delta) / 100, 0, -0.05);
        return '<div class="kpi ' + sem + '"><div class="kpi__glow" aria-hidden="true"></div><div class="kpi__dots" aria-hidden="true"></div>' +
        '<div class="kpi__head"><span class="kpi__icon" aria-hidden="true">' + App.icon(k.icon, 20) + '</span>' +
        '<button type="button" class="kpi__link" title="Ver detalle" aria-label="Ver detalle de ' + esc(k.label) + '" data-click="dash.kpi:' + i + '">' + App.icon('arrowUpRight', 14, { sw: 2 }) + '</button></div>' +
        '<div class="kpi__body"><span class="kpi__line"><span class="kpi__value">' + (k.money ? kfmt(r.kpis[i]) : num(r.kpis[i])) + '</span>' + tendencia(k, delta) + '</span>' +
          '<span class="kpi__label">' + esc(k.label) + '</span></div></div>';
      }).join('') +
      '</div></div>'
    );
  }

  function ingresos(s, r) {
    const d = D();
    const cmp = s.dIncCmp !== false;
    const IP = 170;
    const sel = s.dIncHov == null ? 7 : s.dIncHov;
    const I26 = r.ingresos2026;
    const I25 = r.ingresos2025;
    const IM = tope(Math.max.apply(null, I26.concat(I25)));
    const t26 = I26.reduce((a, b) => a + b, 0);
    const t25 = I25.reduce((a, b) => a + b, 0);
    const delta = (t26 / t25 - 1) * 100;
    const ticks = [1, 0.75, 0.5, 0.25, 0].map((f) => Math.round(IM * f * 10) / 10).map((v, i) => ({ label: v ? 'S/ ' + v + 'k' : 'S/ 0', top: (i === 4 ? IP - 1 : Math.round((i * IP) / 4)) + 'px', base: i === 4 }));
    const modes = [['2026', false], ['2026 vs 2025', true]]
      .map(([label, v]) => '<button type="button" class="' + App.cx('mini-seg__btn', cmp === v && 'is-on') + '" aria-pressed="' + (cmp === v) + '" data-click="dash.incCmp:' + v + '">' + label + '</button>')
      .join('');
    const bw = cmp ? '40%' : '58%';
    const bmax = cmp ? '16px' : '26px';
    const bars = d.meses.map((m, i) => {
      const on = i === sel;
      const h1 = Math.round((I26[i] / IM) * IP);
      const h0 = Math.round((I25[i] / IM) * IP);
      const tipB = Math.round((Math.max(I26[i], cmp ? I25[i] : 0) / IM) * IP) + 10;
      const sem = REGLA.ingresos(I26[i], I25[i]);
      const tip = on
        ? '<span class="chart-tip" style="bottom:' + tipB + 'px"><span class="chart-tip__title">' + d.mesesLargos[i] + ' 2026</span>' +
          '<span class="chart-tip__row"><span class="' + App.cx('chart-tip__sw', sem) + '" style="background:' + semColor(C1) + '"></span>2026 · ' + kfmt(I26[i]) + '</span>' +
          (cmp ? '<span class="chart-tip__row"><span class="chart-tip__sw" style="background:var(--color-gray-300)"></span>2025 · ' + kfmt(I25[i]) + '</span>' : '') +
          '</span>'
        : '';
      return (
        '<div class="' + App.cx('inc-col', on && 'is-on') + '" data-enter="dash.incHov:' + i + '" data-click="dash.incHov:' + i + '"><div class="inc-col__area">' + tip +
        (cmp ? '<span class="inc-col__prev" style="width:' + bw + ';height:' + h0 + 'px"></span>' : '') +
        '<span class="' + App.cx('inc-col__cur sem-fill', sem) + '" style="width:' + bw + ';max-width:' + bmax + ';height:' + h1 + 'px"></span>' +
        '</div><span class="inc-col__label">' + m + '</span></div>'
      );
    }).join('');

    return card('dcard--mt',
      head('Ingresos mensuales', 'Recaudación por mes, enero a diciembre', '<div class="mini-seg" role="group" aria-label="Comparar periodos">' + modes + '</div>') +
      '<div class="inc-summary"><span class="inc-total">S/ ' + (t26 / 1000).toFixed(2) + ' M</span>' +
      '<span class="' + App.cx('inc-delta', delta < 0 && 'is-neg') + '">' + (delta < 0 ? '' : '+') + delta.toFixed(1) + '% vs 2025</span><span class="inc-fill"></span>' +
      '<span class="legend">' +
      // Semáforo: la leyenda explica la regla de color de cada mes; en modo marca, la serie 2026.
      (s.colores === 'marca'
        ? '<span class="legend__item"><span class="legend__sw legend__sw--bar"></span>2026</span>'
        : '<span class="legend__item"><span class="legend__sw sem-fill sem--ok"></span>Sobre 2025</span>' +
          '<span class="legend__item"><span class="legend__sw sem-fill sem--warn"></span>Hasta −5 %</span>' +
          '<span class="legend__item"><span class="legend__sw sem-fill sem--ko"></span>Más de −5 %</span>') +
      (cmp ? '<span class="legend__item"><span class="legend__sw"></span>2025</span>' : '') + '</span></div>' +
      '<div class="inc-chart"><div class="inc-axis" aria-hidden="true">' +
      ticks.map((y) => '<span class="inc-axis__tick" style="top:' + y.top + '">' + y.label + '</span>').join('') +
      '</div><div class="inc-plot">' +
      ticks.map((y) => '<span class="' + App.cx('inc-grid', y.base && 'inc-grid--base') + '" style="top:' + y.top + '" aria-hidden="true"></span>').join('') +
      '<div class="inc-bars">' + bars + '</div></div></div>'
    );
  }

  /** Anillos del embudo (viewBox 184 × 184): centro y radio de cada etapa. */
  const EMB = { c: 92, r: (i) => 82 - i * 15 };
  /** Punto del anillo a `g` grados desde arriba, en sentido horario. */
  const embPunto = (r, g) => [EMB.c + r * Math.sin((g * Math.PI) / 180), EMB.c - r * Math.cos((g * Math.PI) / 180)];
  /** Trazo de 0 a `g` grados: solo el tramo con datos responde al cursor. */
  function embArco(r, g) {
    const p = (x) => embPunto(r, x).map((n) => n.toFixed(2)).join(' ');
    const a = ' A' + r + ' ' + r + ' 0 0 1 ';
    const fin = Math.min(g, 359.9);
    return 'M' + p(0) + (fin > 180 ? a + p(180) : '') + a + p(fin);
  }

  /** Detalle de la etapa: se abre hacia afuera del centro para no tapar la conversión. */
  function embudoTip(rows, hov) {
    const h = hov || { i: 0, g: 0, on: false };
    const e = rows[h.i];
    const p = embPunto(e.r, h.g);
    const left = Math.round(Math.min(Math.max(p[0], 28), 160));
    const arriba = h.g <= 90 || h.g >= 270;
    const top = Math.round(arriba ? Math.min(p[1], 82) : Math.max(p[1], 100)); // libra el texto central
    return (
      '<span class="' + App.cx('chart-tip ring__tip', arriba && 'is-up', h.on && 'is-on') + '" aria-hidden="true" style="left:' + left + 'px;top:' + top + 'px">' +
      '<span class="chart-tip__title chart-tip__row"><span class="' + App.cx('legend-row__dot', e.sem) + '" style="background:var(--zg-emb-' + (h.i + 1) + ', ' + semColor(e.dot) + ')"></span>' + esc(e.etapa) + '</span>' +
      '<span class="chart-tip__row">' + e.value + ' personas · ' + e.pct + '</span></span>'
    );
  }

  function embudo(s, r0) {
    const d = D();
    const E = d.embudo.map((e, i) => [e[0], r0.embudo[i]]);
    const eMax = E[0][1];
    const rows = E.map((e, i) => {
      const pct = e[1] / eMax;
      const r = EMB.r(i);
      const C = 2 * Math.PI * r;
      return { name: e[0], etapa: e[0].replace(/^\d+\.\s*/, ''), g: Math.round(pct * 360), value: num(e[1]), pct: Math.round(pct * 100) + '%', r: r, stroke: d.embudoColores[i], dot: d.embudoPuntos[i], sem: i ? REGLA.etapa(E[i - 1][1] ? e[1] / E[i - 1][1] : 0) : 'sem--ok', dash: (C * pct - (pct < 1 ? 0.01 : 0)).toFixed(1) + ' ' + C.toFixed(1) };
    });
    const hov = s.dEmb;
    const on = (i) => !!hov && hov.on && hov.i === i;
    const convR = eMax ? E[E.length - 1][1] / eMax : 0;
    const conv = Math.round(convR * 100) + '%';
    // Colores reales: --zg-emb-N (themes.css) da un tono por etapa; sin él (modo marca) rige el color de la institución.
    const tono4 = (i, c) => 'var(--zg-emb-' + (i + 1) + ', ' + semColor(c) + ')';
    return card('dcard--embudo',
      '<h2 class="dcard__title dcard__title--15">Embudo de matrícula</h2><span class="dcard__sub dcard__sub--sm">del lead a la matrícula</span>' +
      '<div class="dcard__split"><div class="ring"><svg width="184" height="184" viewBox="0 0 184 184" role="group" aria-label="Etapas del embudo de matrícula"><defs><linearGradient id="zgEmbGrad" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" style="stop-color:var(--zg-g-emb0,var(--zg-acc2))"></stop><stop offset="1" style="stop-color:var(--zg-accent)"></stop></linearGradient></defs>' +
      rows.map((e, i) =>
        '<circle cx="92" cy="92" r="' + e.r + '" fill="none" stroke-width="10" style="stroke:var(--color-gray-100)"></circle>' +
        '<circle class="' + App.cx('ring__arc', e.sem, on(i) && 'is-on') + '" cx="92" cy="92" r="' + e.r + '" fill="none" style="--i:' + i + ';stroke:' + tono4(i, e.stroke) + '" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + e.dash + '" transform="rotate(-90 92 92)"></circle>'
      ).join('') +
      rows.map((e, i) =>
        '<path class="ring__hit" d="' + embArco(e.r, e.g) + '" tabindex="0" role="img" aria-label="' + esc(e.etapa + ': ' + e.value + ' personas, ' + e.pct) + '"' +
        ' data-move="dash.emb" data-click="dash.emb" data-leave="dash.embOut" data-focus="dash.embFoco" data-blur="dash.embOut" data-idx="' + i + '" data-fin="' + e.g + '"></path>'
      ).join('') +
      '</svg><div class="ring__center"><span class="' + App.cx('ring__value sem-txt', REGLA.conversion(convR)) + '">' + conv + '</span><span class="ring__label">conversión</span></div>' + embudoTip(rows, hov) + '</div>' +
      '<div class="legend-rows">' +
      rows.map((e, i) => '<div class="' + App.cx('legend-row', on(i) && 'is-on') + '"><span class="' + App.cx('legend-row__dot', e.sem) + '" style="background:' + tono4(i, e.dot) + '" aria-hidden="true"></span><span class="legend-row__name">' + esc(e.name) + '</span><span class="legend-row__value">' + e.value + '</span><span class="legend-row__pct">' + e.pct + '</span></div>').join('') +
      '</div></div>'
    );
  }

  function pagos(s) {
    const d = D();
    const f = sedeTarjeta(s, 'dPagSede');
    const P = resumen(f.sedes).pagos;
    const rows = d.pagos.map((p, i) => ({ m: p[0], mi: p[1], tot: P[i][0] + P[i][1] + P[i][2], pa: P[i][0], pe: P[i][1], ve: P[i][2] }));
    const max = Math.max.apply(null, rows.map((r) => r.tot)) * 1.02;
    const sPa = rows.reduce((a, r) => a + r.pa, 0);
    const sPe = rows.reduce((a, r) => a + r.pe, 0);
    const sVe = rows.reduce((a, r) => a + r.ve, 0);
    const sT = sPa + sPe + sVe;
    const sum = [['Pagado', sPa, 'pagado'], ['Pendiente', sPe, 'pendiente'], ['Vencido', sVe, 'vencido']]
      .map(([label, v, k]) =>
        '<div class="pag-sum__item"><span class="pag-sum__label">' + estadoIc(k) + label + '</span>' +
        '<span class="pag-sum__nums"><span class="pag-sum__value">' + kfmt(v) + '</span>' + badgeEstado(k, Math.round((v / sT) * 100) + '%') + '</span></div>'
      ).join('');
    const bars = rows.map((r, i) => {
      const h = 'var(--pp) * ' + (r.tot / max).toFixed(4);
      const hov = s.dPagHov === i;
      const op = s.dPagHov == null || hov ? 1 : 0.55;
      const tip = hov
        ? '<span class="chart-tip" style="bottom:calc(' + h + ' + 34px)"><span class="chart-tip__title">' + d.mesesLargos[r.mi] + ' 2026</span>' +
          '<span class="chart-tip__row">' + estadoIc('pagado', 14) + 'Pagado ' + badgeEstado('pagado', kfmt(r.pa)) + '</span>' +
          '<span class="chart-tip__row">' + estadoIc('pendiente', 14) + 'Pendiente ' + badgeEstado('pendiente', kfmt(r.pe)) + '</span>' +
          '<span class="chart-tip__row">' + estadoIc('vencido', 14) + 'Vencido ' + badgeEstado('vencido', kfmt(r.ve)) + '</span></span>'
        : '';
      return (
        '<div class="vbars__col" data-enter="dash.hov:dPagHov" data-leave="dash.unhov:dPagHov" data-click="dash.hov:dPagHov" data-idx="' + i + '">' + tip +
        '<span class="' + App.cx('vbars__pct sem-txt', REGLA.pagado(r.tot ? r.pa / r.tot : 0)) + '">' + Math.round((r.pa / r.tot) * 100) + '%</span>' +
        '<span class="vbars__stack" style="height:calc(' + h + ');opacity:' + op + '">' +
        '<span class="vbars__seg" style="height:' + ((r.pa / r.tot) * 100).toFixed(2) + '%;background:' + PAGO.pagado + '"></span>' +
        '<span class="vbars__seg" style="height:' + ((r.pe / r.tot) * 100).toFixed(2) + '%;background:' + PAGO.pendiente + ';border-bottom:' + (r.pe > 0 ? '2px solid var(--color-white)' : '0') + '"></span>' +
        '<span class="vbars__seg" style="height:' + ((r.ve / r.tot) * 100).toFixed(2) + '%;background:' + PAGO.vencido + ';border-bottom:' + (r.ve > 0 ? '2px solid var(--color-white)' : '0') + '"></span>' +
        '</span></div>'
      );
    }).join('');
    return card('',
      head('Estado de pagos', 'Cuotas del periodo ' + s.dashPeriodo + ' por mes de vencimiento', select('dash-pag-sede', 180, f.value, f.opts, 'dash.set:dPagSede')) +
      '<div class="pag-sum">' + sum + '</div>' +
      '<div class="vbars">' + bars + '</div>' +
      '<div class="vbars__labels">' + rows.map((r) => '<span class="vbars__label">' + r.m + '</span>').join('') + '</div>'
    );
  }

  /** Productos a la vista en cada tarjeta; el resto se ve en el listado completo. */
  const TOP = 5;

  /** Cuentas por cobrar de la sede elegida en la tarjeta, de mayor a menor deuda. */
  function deudasVm(s) {
    const f = sedeTarjeta(s, 'dDeuSede');
    const r = resumen(f.sedes);
    const rows = D().deudas
      .map((x, i) => ({ name: x[0], ve: r.deuVencido[i], pv: r.deuPorVencer[i], tot: r.deuVencido[i] + r.deuPorVencer[i] }))
      .sort((a, b) => b.tot - a.tot);
    return {
      f: f, rows: rows,
      tot: rows.reduce((a, x) => a + x.tot, 0),
      max: Math.max.apply(null, rows.map((x) => x.tot)) || 1, // escala común: la barra del mayor producto ocupa todo el ancho
    };
  }
  const deuLeyenda = () =>
    '<div class="deu-legend"><span class="deu-legend__item"><span class="deu-legend__dot deu--ve" aria-hidden="true"></span>Vencido</span><span class="deu-legend__item"><span class="deu-legend__dot deu--pv" aria-hidden="true"></span>Por vencer</span></div>';
  const deuTotal = (v) =>
    '<div class="deu-total"><span class="deu-total__value">' + money(v.tot) + '</span><span class="deu-total__label">por cobrar</span></div>';
  function deuFilas(rows, max) {
    const seg = (cls, n, tot) => '<span class="deu-row__bar ' + cls + '" style="width:' + (tot ? (n / tot) * 100 : 0).toFixed(1) + '%"></span>';
    const sub = (estado, label, n) =>
      '<span class="deu-row__sub" role="img" aria-label="' + label + ': ' + money(n) + '">' + badgeEstado(estado, money(n)) + '</span>';
    // Una sola barra por producto: su largo es la deuda total (frente al mayor) y se reparte en vencido + por vencer
    return '<ul class="deu-rows">' + rows.map((x) =>
      '<li class="deu-row"><span class="deu-row__name">' + esc(x.name) + '</span><span class="deu-row__value">' + money(x.tot) + '</span>' +
      '<span class="deu-row__track" aria-hidden="true"><span class="deu-row__stack" style="width:' + ((x.tot / max) * 100).toFixed(1) + '%">' +
      seg('deu--ve', x.ve, x.tot) + seg('deu--pv', x.pv, x.tot) + '</span></span>' +
      '<span class="deu-row__subs">' + sub('vencido', 'Vencido', x.ve) + sub('pendiente', 'Por vencer', x.pv) + '</span></li>'
    ).join('') + '</ul>';
  }

  /** Pie de tarjeta: cuántos productos se ven y botón que abre el listado completo. */
  const verTodos = (id, top, n) =>
    '<div class="deu-foot"><span>Mostrando Top ' + top + ' de ' + n + '</span>' +
    '<button type="button" class="kpi__link" id="' + id + '-ver" title="Ver los ' + n + ' productos" aria-label="Ver los ' + n + ' productos" aria-haspopup="dialog" data-click="dash.verTodos:' + id + '">' +
    App.icon('arrowUpRight', 14, { sw: 2 }) + '</button></div>';

  function deudas(s) {
    const v = deudasVm(s);
    const n = v.rows.length;
    const top = v.rows.slice(0, TOP);
    return card('dcard--deu',
      '<div class="dcard__head"><div class="dcard__titles"><h2 class="dcard__title">Cuentas por cobrar por producto</h2>' + deuLeyenda() + '</div>' +
      select('dash-deu-sede', 150, v.f.value, v.f.opts, 'dash.set:dDeuSede') + '</div>' +
      deuTotal(v) +
      '<div class="deu-view"><div class="deu-scroll" tabindex="0" role="region" aria-label="Productos con mayor deuda">' + deuFilas(top, v.max) + '</div></div>' +
      verTodos('deu', top.length, n)
    );
  }

  /** Matriculados por producto de la modalidad elegida en la tarjeta, de mayor a menor. */
  function productosVm(s, r) {
    // Filtro propio de la tarjeta: no toca los demás gráficos ni los filtros generales.
    const mods = D().modalidad.map((m) => m[0]);
    const mi = mods.indexOf(s.dProdMod);
    const rows = D().carreras.slice(1)
      .map((c, i) => ({ name: c, n: mi < 0 ? r.carreras[i] : r.carrerasMod[i][mi] }))
      .sort((a, b) => b.n - a.n);
    return { mods: mods, mod: mi < 0 ? 'Todas' : mods[mi], rows: rows, tot: rows.reduce((a, x) => a + x.n, 0), max: rows[0].n || 1, prom: promedio(rows.map((x) => x.n)) };
  }
  function prodPct(n, tot) {
    const p = tot ? (n / tot) * 100 : 0;
    return n && p < 0.5 ? '<1%' : Math.round(p) + '%';
  }
  const prodFilas = (v) =>
    '<ul class="pm-rows">' + v.rows.map((x) =>
      '<li class="pm-row"><span class="pm-row__name" title="' + esc(x.name) + '">' + esc(x.name) + '</span>' +
      '<span class="pm-row__track" aria-hidden="true"><span class="' + App.cx('pm-row__bar sem-fill', tonoProm(x.n, v.prom)) + '" style="width:' + ((x.n / v.max) * 100).toFixed(2) + '%"></span></span>' +
      '<span class="pm-row__value">' + num(x.n) + '</span><span class="' + App.cx('pm-row__pct sem-txt', tonoProm(x.n, v.prom)) + '">' + esc(prodPct(x.n, v.tot)) + '</span></li>'
    ).join('') + '</ul>';
  const prodTotal = (v) => '<div class="prod-total">Total matriculados: <span class="prod-total__value">' + num(v.tot) + '</span></div>';

  function productos(s, r) {
    const v = productosVm(s, r);
    return card('dcard--deu dcard--fill',
      '<div class="dcard__head"><div class="dcard__titles"><h2 class="dcard__title">Estudiantes matriculados por producto</h2></div>' +
      '<label class="prod-filter">Modalidad' + select('dash-prod-mod', 180, v.mod, App.PSelect.options('Todas', v.mods), 'dash.set:dProdMod') + '</label></div>' +
      '<div class="pm-view"><div class="pm-scroll" tabindex="0" role="region" aria-label="Estudiantes matriculados por producto">' + prodFilas(v) + '</div></div>' +
      prodTotal(v) + verTodos('prod', Math.min(TOP, v.rows.length), v.rows.length)
    );
  }

  /** Listado completo de una tarjeta. Se pinta fuera de la página, junto a los demás modales. */
  function modalTodos(titulo, sub, resumenHtml, filas) {
    return (
      '<div class="backdrop" data-key="dash-modal" data-keydown="dash.verTecla"><div class="modal modal--plain deu-modal" id="dash-modal" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="dash-modal-t">' +
      '<div class="modal__head"><div class="dcard__titles"><span id="dash-modal-t" class="modal__title">' + esc(titulo) + '</span>' +
      '<span class="modal__sub">' + esc(sub) + '</span></div>' +
      '<button type="button" class="close-btn close-btn--small" title="Cerrar" aria-label="Cerrar" data-click="dash.verCerrar">' + App.icon('close', 18) + '</button></div>' +
      '<div class="deu-modal__sum">' + resumenHtml + '</div>' +
      '<div class="deu-modal__body" tabindex="0" role="region" aria-label="Todos los productos">' + filas + '</div></div></div>'
    );
  }
  function renderOverlay(s) {
    if (s.tab !== 'Dashboard' || !s.dTodos) return '';
    if (s.dTodos === 'prod') {
      const p = productosVm(s, resumen(sedesSel(s)));
      const sede = s.dashSede === 'Todas' ? 'Todas las sedes' : s.dashSede;
      const mod = p.mod === 'Todas' ? 'Todas las modalidades' : p.mod;
      return modalTodos('Estudiantes matriculados por producto', p.rows.length + ' productos · ' + sede + ' · ' + mod, prodTotal(p), prodFilas(p));
    }
    const v = deudasVm(s);
    return modalTodos('Cuentas por cobrar por producto', v.rows.length + ' productos · ' + (v.f.value === 'Todas' ? 'Todas las sedes' : v.f.value),
      deuTotal(v) + deuLeyenda(), deuFilas(v.rows, v.max));
  }

  function sedes(s, r) {
    const d = D();
    const ci = Math.max(0, d.carreras.indexOf(s.dSedeCar || 'Todas'));
    const vals = r.sedes.map((x) => (ci ? x.carreras[ci - 1] : x.mat));
    const max = Math.max.apply(null, vals);
    const prom = promedio(vals);
    const hi = s.dSedeHov == null ? vals.indexOf(max) : s.dSedeHov;
    const total = num(vals.reduce((a, b) => a + b, 0));
    const barras = App.responsive.esMovil()
      // Móvil: las sedes no caben lado a lado con su nombre; se listan como barras horizontales.
      ? '<div class="prod-list sede-list">' +
        r.sedes.map((x, i) =>
          '<button type="button" class="' + App.cx('prod-row', i === hi && 'is-on') + '" aria-pressed="' + (i === hi) + '" data-click="dash.hov:dSedeHov" data-idx="' + i + '">' +
          '<span class="prod-row__name">' + esc(x.nombre) + '</span>' +
          '<span class="prod-row__track"><span class="' + App.cx('prod-row__bar sem-fill', tonoProm(vals[i], prom)) + '" style="width:' + ((vals[i] / max) * 100).toFixed(1) + '%"></span></span>' +
          '<span class="prod-row__value">' + num(vals[i]) + '</span></button>'
        ).join('') + '</div>'
      : null;
    return card('dcard--fill',
      head('Matrículas por sede', total + ' matriculados en ' + s.dashPeriodo, select('dash-sede-car', 200, s.dSedeCar || 'Todas', App.PSelect.options('Todas=Todas las carreras', d.carreras.slice(1)), 'dash.set:dSedeCar')) +
      (barras || '<div class="sede-bars">' +
      r.sedes.map((x, i) =>
        '<div class="' + App.cx('sede-col', i === hi && 'is-on') + '" data-enter="dash.hov:dSedeHov" data-leave="dash.unhov:dSedeHov" data-idx="' + i + '">' +
        '<span class="sede-col__value">' + num(vals[i]) + '</span>' +
        '<span class="' + App.cx('sede-col__bar sem-fill', tonoProm(vals[i], prom)) + '" style="height:' + Math.max(4, Math.round((vals[i] / max) * 160)) + 'px"></span></div>'
      ).join('') +
      '</div><div class="sede-labels">' +
      r.sedes.map((x, i) => '<span class="' + App.cx('sede-label', i === hi && 'is-on') + '">' + esc(App.format.silabas(x.nombre)) + '</span>').join('') +
      '</div>')
    );
  }

  /** Tramo de llenado (colores reales): >= 90 % verde · >= 85 % ámbar · menos, celeste. */
  const llenTramo = (p) => (p >= 90 ? 'hi' : p >= 85 ? 'mid' : 'lo');
  function llenarse(res) {
    return card('dcard--llenarse dcard--fill',
      '<div class="llen-head"><h2 class="dcard__title">Promociones por llenarse</h2>' +
      '<button type="button" class="llen-link" data-click="nav.item:promos">Ver promociones' + App.icon('chevRight', 13, { sw: 2 }) + '</button></div>' +
      '<div class="tbl-scroll"><table class="llen"><thead><tr><th>PROGRAMA</th><th class="llen__sede">SEDE</th><th class="llen__sec">SECCIONES</th><th class="llen__cup">CUPOS</th><th class="llen__fill">LLENADO</th></tr></thead><tbody>' +
      res.llenarse.map((r) => {
        const pct = Math.round((r.mat / r.cap) * 100);
        return (
          '<tr class="llen--' + llenTramo(pct) + '"><td class="llen__code">' + esc(r.code) + '</td>' +
          '<td class="llen__meta"><span class="llen__sedewrap"><span class="llen__sedeic">' + App.icon('building', 16) + '</span><span class="llen__sedename">' + esc(r.sede) + '</span></span></td>' +
          '<td class="llen__secs"><span class="llen__badge">' + r.sec + ' secciones</span></td>' +
          '<td class="llen__count">' + r.cap + '</td>' +
          '<td class="llen__bar"><span class="llen__nums"><strong class="llen__mat">' + r.mat + '</strong><span class="llen__pct">' + pct + '%</span></span>' +
          '<span class="llen__track"><span class="llen__fillbar" style="width:' + Math.min(pct, 100) + '%"></span></span></td></tr>'
        );
      }).join('') +
      '</tbody></table></div>'
    );
  }

  function modalidad(s, r) {
    const M = D().modalidad.map((m, i) => [m[0], r.modalidad[i], m[2]]);
    const T = M.reduce((a, m) => a + m[1], 0);
    const MC = 2 * Math.PI * 68;
    let cum = 0;
    const rows = M.map((m, i) => {
      const p = m[1] / T;
      const row = { name: m[0], value: num(m[1]), pct: Math.round(p * 100) + '%', color: m[2], ic: MOD_IC[i], dash: Math.max(0, MC * p - 3).toFixed(1) + ' ' + MC.toFixed(1), off: (-MC * cum).toFixed(1) };
      cum += p;
      return row;
    });
    return card('dcard--mod dcard--fill',
      '<h2 class="dcard__title">Estudiantes por modalidad</h2><span class="dcard__sub dcard__sub--block">Matriculados en ' + esc(s.dashPeriodo) + '</span>' +
      '<div class="dcard__split"><div class="ring ring--mod"><svg width="168" height="168" viewBox="0 0 168 168" aria-hidden="true"><circle cx="84" cy="84" r="68" fill="none" stroke-width="20" style="stroke:var(--color-gray-100)"></circle>' +
      rows.map((m) => '<circle cx="84" cy="84" r="68" fill="none" stroke-width="20" stroke-dasharray="' + m.dash + '" stroke-dashoffset="' + m.off + '" transform="rotate(-90 84 84)" style="stroke:' + m.color + '"></circle>').join('') +
      '</svg><div class="ring__center"><span class="ring__value">' + num(T) + '</span><span class="ring__label">estudiantes</span></div></div>' +
      '<div class="legend-rows legend-rows--16">' +
      rows.map((m) => '<div class="legend-row legend-row--mod">' + rowIc(m.ic) + '<span class="legend-row__name">' + esc(m.name) + '</span><span class="legend-row__value">' + m.value + '</span><span class="legend-row__pct">' + badge(m.pct, null, m.color) + '</span></div>').join('') +
      '</div></div>'
    );
  }

  function render(s) {
    const r = resumen(sedesSel(s));
    return (
      '<div class="dash" data-key="dashboard">' +
      hero(s) +
      '<div class="dash-top"><div class="dash-main">' + kpis(r) + ingresos(s, r) + '</div></div>' +
      '<div class="dash-bento dash-bento--cobranza">' + pagos(s) + deudas(s) + '</div>' +
      '<div class="dash-bento dash-bento--matricula"><div class="dash-cell">' + productos(s, r) + '</div><div class="dash-cell">' + sedes(s, r) + '</div></div>' +
      '<div class="dash-bento dash-bento--oferta"><div class="dash-cell">' + llenarse(r) + '</div><div class="dash-cell">' + modalidad(s, r) + '</div><div class="dash-cell dash-cell--embudo">' + embudo(s, r) + '</div></div>' +
      '</div>'
    );
  }

  function embMostrar(i, g) {
    const h = store().get().dEmb;
    if (!h || !h.on || h.i !== i || h.g !== g) store().set({ dEmb: { i: i, g: g, on: true } });
  }
  /** Oculta el detalle conservando etapa y posición, para que se desvanezca en su sitio. */
  function embOcultar(i) {
    const h = store().get().dEmb;
    if (h && h.on && (i == null || h.i === i)) store().set({ dEmb: Object.assign({}, h, { on: false }) });
  }
  // Táctil: tocar fuera de los segmentos cierra el detalle.
  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' && !(e.target.closest && e.target.closest('.ring__hit'))) embOcultar();
  });

  const foco = (id) => requestAnimationFrame(() => { const el = document.getElementById(id); if (el) el.focus(); });
  /** Cierra el listado completo y devuelve el foco al botón que lo abrió. */
  function verCerrar() {
    const id = store().get().dTodos;
    store().set({ dTodos: null });
    foco(id + '-ver');
  }

  App.actions.register({
    'dash.verTodos': (ctx) => {
      store().set({ dTodos: ctx.arg });
      foco('dash-modal');
    },
    'dash.verCerrar': verCerrar,
    'dash.verTecla': (ctx) => {
      if (ctx.ev.key === 'Escape') return verCerrar();
      if (ctx.ev.key !== 'Tab') return;
      // El foco no sale del modal: alterna entre «Cerrar» y el listado.
      const f = document.querySelectorAll('#dash-modal .close-btn, #dash-modal .deu-modal__body');
      ctx.ev.preventDefault();
      f[document.activeElement === f[0] ? 1 : 0].focus();
    },
    // Cursor o toque sobre un segmento: el detalle sigue el arco en pasos de 10°.
    'dash.emb': (ctx) => {
      const b = ctx.el.ownerSVGElement.getBoundingClientRect();
      const g = (Math.atan2(ctx.ev.clientX - b.left - b.width / 2, b.top + b.height / 2 - ctx.ev.clientY) * 180) / Math.PI;
      embMostrar(Number(ctx.data.idx), (Math.round(g / 10) * 10 + 360) % 360);
    },
    'dash.embFoco': (ctx) => {
      if (ctx.el.matches(':focus-visible')) embMostrar(Number(ctx.data.idx), Math.round(Number(ctx.data.fin) / 2));
    },
    'dash.embOut': (ctx) => embOcultar(Number(ctx.data.idx)),
    // Al cambiar la sede general, los filtros y resaltados de cada tarjeta vuelven a su valor inicial.
    'dash.sede': (ctx) => store().set({ dashSede: ctx.value, dPagSede: 'Todas', dDeuSede: 'Todas', dPagHov: null, dSedeHov: null }),
    'dash.set': (ctx) => store().set({ [ctx.arg]: ctx.value }),
    'dash.kpi': (ctx) => store().set(D().kpis[Number(ctx.arg)].go),
    'dash.incCmp': (ctx) => store().set({ dIncCmp: ctx.arg === 'true' }),
    'dash.incHov': (ctx) => {
      const i = Number(ctx.arg);
      if (store().get().dIncHov !== i) store().set({ dIncHov: i });
    },
    'dash.hov': (ctx) => store().set({ [ctx.arg]: Number(ctx.data.idx) }),
    'dash.unhov': (ctx) => {
      if (store().get()[ctx.arg] === Number(ctx.data.idx)) store().set({ [ctx.arg]: null });
    },
  });

  App.dashboard = { render, renderOverlay };
})();
