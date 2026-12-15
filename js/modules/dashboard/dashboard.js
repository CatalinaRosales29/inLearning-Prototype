/**
 * Dashboard (Inicio). En Angular: DashboardComponent con subcomponentes por tarjeta
 * (<app-kpi-card>, <app-ingresos-chart>, <app-embudo>, <app-estado-pagos>, …).
 *
 * Estado propio: dashSede, dashPeriodo, dIncCmp, dIncHov, dPagSede, dPagHov, dDeuSede,
 *                dSedeCar, dSedeHov, dashBar, dashHover.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const D = () => App.data.dashboard;
  const store = () => App.ctx.store;
  const num = (n) => Number(n).toLocaleString('en-US');

  const C1 = 'var(--zg-c1)';
  const C2 = 'var(--zg-c2)';
  const C3 = 'var(--zg-c3)';
  const money = (n) => 'S/ ' + num(Math.round(n));
  const kfmt = (n) => (n >= 1000 ? 'S/ ' + (n / 1000).toFixed(2) + ' M' : 'S/ ' + Math.round(n) + 'k');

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

  function kpis(r) {
    return (
      '<div class="kpis-wrap"><div class="kpis">' +
      D().kpis.map((k, i) =>
        '<div class="kpi"><div class="kpi__glow" aria-hidden="true"></div><div class="kpi__dots" aria-hidden="true"></div>' +
        '<div class="kpi__head"><span class="kpi__icon" aria-hidden="true">' + App.icon(k.icon, 20) + '</span>' +
        '<button type="button" class="kpi__link" title="Ver detalle" aria-label="Ver detalle de ' + esc(k.label) + '" data-click="dash.kpi:' + i + '">' + App.icon('arrowUpRight', 14, { sw: 2 }) + '</button></div>' +
        '<div class="kpi__body"><span class="kpi__value">' + (k.money ? kfmt(r.kpis[i]) : num(r.kpis[i])) + '</span><span class="kpi__label">' + esc(k.label) + '</span></div></div>'
      ).join('') +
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
      const tip = on
        ? '<span class="chart-tip" style="bottom:' + tipB + 'px"><span class="chart-tip__title">' + d.mesesLargos[i] + ' 2026</span>' +
          '<span class="chart-tip__row"><span class="chart-tip__sw" style="background:' + C1 + '"></span>2026 · ' + kfmt(I26[i]) + '</span>' +
          (cmp ? '<span class="chart-tip__row"><span class="chart-tip__sw" style="background:var(--color-gray-300)"></span>2025 · ' + kfmt(I25[i]) + '</span>' : '') +
          '</span>'
        : '';
      return (
        '<div class="' + App.cx('inc-col', on && 'is-on') + '" data-enter="dash.incHov:' + i + '" data-click="dash.incHov:' + i + '"><div class="inc-col__area">' + tip +
        (cmp ? '<span class="inc-col__prev" style="width:' + bw + ';height:' + h0 + 'px"></span>' : '') +
        '<span class="inc-col__cur" style="width:' + bw + ';max-width:' + bmax + ';height:' + h1 + 'px"></span>' +
        '</div><span class="inc-col__label">' + m + '</span></div>'
      );
    }).join('');

    return card('dcard--mt',
      head('Ingresos mensuales', 'Recaudación por mes, enero a diciembre', '<div class="mini-seg" role="group" aria-label="Comparar periodos">' + modes + '</div>') +
      '<div class="inc-summary"><span class="inc-total">S/ ' + (t26 / 1000).toFixed(2) + ' M</span>' +
      '<span class="inc-delta">' + (delta < 0 ? '' : '+') + delta.toFixed(1) + '% vs 2025</span><span class="inc-note">acumulado 2026</span><span class="inc-fill"></span>' +
      '<span class="legend"><span class="legend__item"><span class="legend__sw legend__sw--bar"></span>2026</span>' +
      (cmp ? '<span class="legend__item"><span class="legend__sw"></span>2025</span>' : '') + '</span></div>' +
      '<div class="inc-chart"><div class="inc-axis" aria-hidden="true">' +
      ticks.map((y) => '<span class="inc-axis__tick" style="top:' + y.top + '">' + y.label + '</span>').join('') +
      '</div><div class="inc-plot">' +
      ticks.map((y) => '<span class="' + App.cx('inc-grid', y.base && 'inc-grid--base') + '" style="top:' + y.top + '" aria-hidden="true"></span>').join('') +
      '<div class="inc-bars">' + bars + '</div></div></div>'
    );
  }

  function embudo(r0) {
    const d = D();
    const E = d.embudo.map((e, i) => [e[0], r0.embudo[i]]);
    const eMax = E[0][1];
    const rows = E.map((e, i) => {
      const pct = e[1] / eMax;
      const r = 82 - i * 15;
      const C = 2 * Math.PI * r;
      return { name: e[0], value: num(e[1]), pct: Math.round(pct * 100) + '%', r: r, stroke: d.embudoColores[i], dot: d.embudoPuntos[i], dash: (C * pct - (pct < 1 ? 0.01 : 0)).toFixed(1) + ' ' + C.toFixed(1) };
    });
    const conv = Math.round((E[E.length - 1][1] / eMax) * 100) + '%';
    return card('dcard--embudo',
      '<h2 class="dcard__title dcard__title--15">Embudo de matrícula</h2><span class="dcard__sub dcard__sub--sm">del lead a la matrícula</span>' +
      '<div class="dcard__split"><div class="ring"><svg width="184" height="184" viewBox="0 0 184 184" aria-hidden="true"><defs><linearGradient id="zgEmbGrad" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" style="stop-color:var(--zg-g-emb0,var(--zg-acc2))"></stop><stop offset="1" style="stop-color:var(--zg-accent)"></stop></linearGradient></defs>' +
      rows.map((e) =>
        '<circle cx="92" cy="92" r="' + e.r + '" fill="none" stroke-width="10" style="stroke:var(--color-gray-100)"></circle>' +
        '<circle class="ring__arc" cx="92" cy="92" r="' + e.r + '" fill="none" style="stroke:' + e.stroke + '" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + e.dash + '" transform="rotate(-90 92 92)"></circle>'
      ).join('') +
      '</svg><div class="ring__center"><span class="ring__value">' + conv + '</span><span class="ring__label">conversión</span></div></div>' +
      '<div class="legend-rows">' +
      rows.map((e) => '<div class="legend-row"><span class="legend-row__dot" style="background:' + e.dot + '" aria-hidden="true"></span><span class="legend-row__name">' + esc(e.name) + '</span><span class="legend-row__value">' + e.value + '</span><span class="legend-row__pct">' + e.pct + '</span></div>').join('') +
      '</div></div>'
    );
  }

  function pagos(s) {
    const d = D();
    const f = sedeTarjeta(s, 'dPagSede');
    const P = resumen(f.sedes).pagos;
    const rows = d.pagos.map((p, i) => ({ m: p[0], mi: p[1], tot: P[i][0] + P[i][1] + P[i][2], pa: P[i][0], pe: P[i][1], ve: P[i][2] }));
    const max = Math.max.apply(null, rows.map((r) => r.tot)) * 1.02;
    const PP = 140;
    const sPa = rows.reduce((a, r) => a + r.pa, 0);
    const sPe = rows.reduce((a, r) => a + r.pe, 0);
    const sVe = rows.reduce((a, r) => a + r.ve, 0);
    const sT = sPa + sPe + sVe;
    const sum = [['Pagado', sPa, C3], ['Pendiente', sPe, C2], ['Vencido', sVe, C1]]
      .map(([label, v, c]) =>
        '<div class="pag-sum__item"><span class="pag-sum__label"><span class="pag-sum__sw" style="background:' + c + '"></span>' + label + '</span>' +
        '<span class="pag-sum__nums"><span class="pag-sum__value">' + kfmt(v) + '</span><span class="pag-sum__pct">' + Math.round((v / sT) * 100) + '%</span></span></div>'
      ).join('');
    const bars = rows.map((r, i) => {
      const h = Math.round((r.tot / max) * PP);
      const hov = s.dPagHov === i;
      const op = s.dPagHov == null || hov ? 1 : 0.55;
      const tip = hov
        ? '<span class="chart-tip" style="bottom:' + (h + 34) + 'px"><span class="chart-tip__title">' + d.mesesLargos[r.mi] + ' 2026</span>' +
          '<span class="chart-tip__row"><span class="chart-tip__sw" style="background:' + C3 + '"></span>Pagado ' + kfmt(r.pa) + '</span>' +
          '<span class="chart-tip__row"><span class="chart-tip__sw" style="background:' + C2 + '"></span>Pendiente ' + kfmt(r.pe) + '</span>' +
          '<span class="chart-tip__row"><span class="chart-tip__sw" style="background:' + C1 + '"></span>Vencido ' + kfmt(r.ve) + '</span></span>'
        : '';
      return (
        '<div class="vbars__col" data-enter="dash.hov:dPagHov" data-leave="dash.unhov:dPagHov" data-click="dash.hov:dPagHov" data-idx="' + i + '">' + tip +
        '<span class="vbars__pct">' + Math.round((r.pa / r.tot) * 100) + '%</span>' +
        '<span class="vbars__stack" style="height:' + h + 'px;opacity:' + op + '">' +
        '<span class="vbars__seg" style="height:' + ((r.pa / r.tot) * 100).toFixed(2) + '%;background:' + C3 + '"></span>' +
        '<span class="vbars__seg" style="height:' + ((r.pe / r.tot) * 100).toFixed(2) + '%;background:' + C2 + ';border-bottom:' + (r.pe > 0 ? '2px solid var(--color-white)' : '0') + '"></span>' +
        '<span class="vbars__seg" style="height:' + ((r.ve / r.tot) * 100).toFixed(2) + '%;background:' + C1 + ';border-bottom:' + (r.ve > 0 ? '2px solid var(--color-white)' : '0') + '"></span>' +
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

  function deudas(s) {
    const d = D();
    const f = sedeTarjeta(s, 'dDeuSede');
    const V = resumen(f.sedes).deudas;
    const vals = d.deudas.map((x, i) => [x[0], V[i]]).sort((a, b) => b[1] - a[1]);
    const tot = vals.reduce((a, x) => a + x[1], 0);
    const max = vals[0][1];
    return card('',
      head('Deudas pendientes por carrera', 'Pendiente y vencido', select('dash-deu-sede', 150, f.value, f.opts, 'dash.set:dDeuSede'), 'dcard__head--14') +
      '<div class="deu-total"><span class="deu-total__value">' + money(Math.round(tot / 100) * 100) + '</span><span class="deu-total__label">por cobrar</span></div>' +
      '<div class="deu-rows">' +
      vals.map((x) =>
        '<div class="deu-row"><div class="deu-row__top"><span class="deu-row__name">' + esc(x[0]) + '</span>' +
        '<span class="deu-row__nums"><span class="deu-row__value">' + money(Math.round(x[1] / 100) * 100) + '</span><span class="deu-row__pct">' + Math.round((x[1] / tot) * 100) + '%</span></span></div>' +
        '<span class="hbar"><span class="hbar__fill" style="width:' + ((x[1] / max) * 100).toFixed(1) + '%"></span></span></div>'
      ).join('') +
      '</div>'
    );
  }

  function productos(s, r) {
    const P = D().carreras.slice(1).map((c, i) => [c, r.carreras[i]]);
    const pMax = Math.max.apply(null, P.map((p) => p[1]));
    const sel = s.dashBar == null ? P.findIndex((p) => p[1] === pMax) : s.dashBar;
    const total = num(P.reduce((a, p) => a + p[1], 0));
    return card('dcard--prod dcard--fill',
      '<div class="dcard__head prod-head"><div class="dcard__titles"><h2 class="dcard__title">Estudiantes por producto</h2><span class="dcard__sub">matriculados</span></div></div>' +
      '<div class="prod-list">' +
      P.map((p, i) => {
        const on = i === sel;
        const hov = s.dashHover === i;
        return (
          '<button type="button" class="' + App.cx('prod-row', on ? 'is-on' : hov && 'is-hover') + '" aria-pressed="' + on + '" aria-label="' + esc(p[0] + ': ' + num(p[1]) + ' matriculados') + '"' +
          ' data-click="dash.bar:' + i + '" data-enter="dash.hov:dashHover" data-leave="dash.unhov:dashHover" data-idx="' + i + '">' +
          '<span class="prod-row__name">' + esc(p[0]) + '</span>' +
          '<span class="prod-row__track"><span class="prod-row__bar" style="width:' + ((p[1] / pMax) * 100).toFixed(1) + '%"></span></span>' +
          '<span class="prod-row__value">' + num(p[1]) + '</span></button>'
        );
      }).join('') +
      '</div><div class="prod-total"><span>Total matriculados</span><span class="prod-total__value">' + total + '</span></div>'
    );
  }

  function sedes(s, r) {
    const d = D();
    const ci = Math.max(0, d.carreras.indexOf(s.dSedeCar || 'Todas'));
    const vals = r.sedes.map((x) => (ci ? x.carreras[ci - 1] : x.mat));
    const max = Math.max.apply(null, vals);
    const hi = s.dSedeHov == null ? vals.indexOf(max) : s.dSedeHov;
    const total = num(vals.reduce((a, b) => a + b, 0));
    const barras = App.responsive.esMovil()
      // Móvil: las sedes no caben lado a lado con su nombre; se listan como barras horizontales.
      ? '<div class="prod-list sede-list">' +
        r.sedes.map((x, i) =>
          '<button type="button" class="' + App.cx('prod-row', i === hi && 'is-on') + '" aria-pressed="' + (i === hi) + '" data-click="dash.hov:dSedeHov" data-idx="' + i + '">' +
          '<span class="prod-row__name">' + esc(x.nombre) + '</span>' +
          '<span class="prod-row__track"><span class="prod-row__bar" style="width:' + ((vals[i] / max) * 100).toFixed(1) + '%"></span></span>' +
          '<span class="prod-row__value">' + num(vals[i]) + '</span></button>'
        ).join('') + '</div>'
      : null;
    return card('dcard--fill',
      head('Matrículas por sede', total + ' matriculados en ' + s.dashPeriodo, select('dash-sede-car', 200, s.dSedeCar || 'Todas', d.carreraOpts, 'dash.set:dSedeCar')) +
      (barras || '<div class="sede-bars">' +
      r.sedes.map((x, i) =>
        '<div class="' + App.cx('sede-col', i === hi && 'is-on') + '" data-enter="dash.hov:dSedeHov" data-leave="dash.unhov:dSedeHov" data-idx="' + i + '">' +
        '<span class="sede-col__value">' + num(vals[i]) + '</span>' +
        '<span class="sede-col__bar" style="height:' + Math.max(4, Math.round((vals[i] / max) * 160)) + 'px"></span></div>'
      ).join('') +
      '</div><div class="sede-labels">' +
      r.sedes.map((x, i) => '<span class="' + App.cx('sede-label', i === hi && 'is-on') + '">' + esc(x.nombre) + '</span>').join('') +
      '</div>')
    );
  }

  function llenarse(res) {
    return card('dcard--llenarse dcard--fill',
      '<div class="llen-head"><h2 class="dcard__title">Promociones por llenarse</h2>' +
      '<button type="button" class="llen-link" data-click="nav.item:promos">Ver programación' + App.icon('chevRight', 13, { sw: 2 }) + '</button></div>' +
      '<table class="llen"><thead><tr><th>PROGRAMA</th><th class="llen__sede">SEDE</th><th class="llen__est">ESTUDIANTES</th><th class="llen__fill">LLENADO</th></tr></thead><tbody>' +
      res.llenarse.map((r) => {
        const pct = Math.round((r.mat / r.cap) * 100);
        return (
          '<tr><td class="llen__code">' + esc(r.code) + '</td><td class="llen__meta">' + esc(r.meta) + '</td><td class="llen__count">' + r.mat + ' / ' + r.cap + '</td>' +
          '<td class="llen__bar"><span class="llen__barwrap"><span class="llen__track"><span class="llen__fillbar" style="width:' + Math.min(pct, 100) + '%"></span></span>' +
          '<span class="' + App.cx('llen__pct', pct >= 90 && 'is-high') + '">' + pct + '%</span></span></td></tr>'
        );
      }).join('') +
      '</tbody></table>'
    );
  }

  function modalidad(s, r) {
    const M = D().modalidad.map((m, i) => [m[0], r.modalidad[i], m[2]]);
    const T = M.reduce((a, m) => a + m[1], 0);
    const MC = 2 * Math.PI * 68;
    let cum = 0;
    const rows = M.map((m) => {
      const p = m[1] / T;
      const row = { name: m[0], value: num(m[1]), pct: Math.round(p * 100) + '%', color: m[2], dash: Math.max(0, MC * p - 3).toFixed(1) + ' ' + MC.toFixed(1), off: (-MC * cum).toFixed(1) };
      cum += p;
      return row;
    });
    return card('dcard--mod dcard--fill',
      '<h2 class="dcard__title">Estudiantes por modalidad</h2><span class="dcard__sub dcard__sub--block">Matriculados en ' + esc(s.dashPeriodo) + '</span>' +
      '<div class="dcard__split"><div class="ring ring--mod"><svg width="168" height="168" viewBox="0 0 168 168" aria-hidden="true"><circle cx="84" cy="84" r="68" fill="none" stroke-width="20" style="stroke:var(--color-gray-100)"></circle>' +
      rows.map((m) => '<circle cx="84" cy="84" r="68" fill="none" stroke-width="20" stroke-dasharray="' + m.dash + '" stroke-dashoffset="' + m.off + '" transform="rotate(-90 84 84)" style="stroke:' + m.color + '"></circle>').join('') +
      '</svg><div class="ring__center"><span class="ring__value">' + num(T) + '</span><span class="ring__label">estudiantes</span></div></div>' +
      '<div class="legend-rows legend-rows--16">' +
      rows.map((m) => '<div class="legend-row legend-row--mod"><span class="legend-row__dot" style="background:' + m.color + '" aria-hidden="true"></span><span class="legend-row__name">' + esc(m.name) + '</span><span class="legend-row__value">' + m.value + '</span><span class="legend-row__pct">' + m.pct + '</span></div>').join('') +
      '</div></div>'
    );
  }

  function render(s) {
    const r = resumen(sedesSel(s));
    const hasBanner = s.alert && s.alert.type !== 'success';
    return (
      '<div class="' + App.cx('dash', hasBanner && 'has-banner') + '" data-key="dashboard">' +
      hero(s) +
      '<div class="dash-top"><div class="dash-main">' + kpis(r) + ingresos(s, r) + '</div><aside class="dash-aside">' + embudo(r) + '</aside></div>' +
      '<div class="dash-bento dash-bento--cobranza">' + pagos(s) + deudas(s) + '</div>' +
      '<div class="dash-bento dash-bento--matricula"><div class="dash-cell">' + productos(s, r) + '</div><div class="dash-cell">' + sedes(s, r) + '</div></div>' +
      '<div class="dash-bento dash-bento--oferta"><div class="dash-cell">' + llenarse(r) + '</div><div class="dash-cell">' + modalidad(s, r) + '</div></div>' +
      '</div>'
    );
  }

  App.actions.register({
    // Al cambiar la sede general, los filtros y resaltados de cada tarjeta vuelven a su valor inicial.
    'dash.sede': (ctx) => store().set({ dashSede: ctx.value, dPagSede: 'Todas', dDeuSede: 'Todas', dPagHov: null, dSedeHov: null, dashBar: null, dashHover: null }),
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
    'dash.bar': (ctx) => store().set({ dashBar: Number(ctx.arg) }),
  });

  App.dashboard = { render };
})();
