/**
 * Dashboard (Inicio): series e indicadores mock.
 * Montos de ingresos y pagos en miles de soles (k).
 *
 * Las cifras base corresponden a Zegel completo. `resumen(inst, sedes)` las reparte por sede
 * (según matriculados y morosidad de App.data.accesos.SEDES) y suma solo las sedes pedidas,
 * así cada total coincide con la suma de sus sedes.
 * En Angular: GET /dashboard?inst=&sedes=&periodo=.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  App.data = App.data || {};

  App.data.dashboard = {
    periodos: ['2026-II', '2026-I', '2025-II'],

    kpis: [
      { label: 'Estudiantes matriculados', value: 4812, icon: 'secs', go: { tab: 'Matrícula' } },
      { label: 'Preinscritos por matricular', value: 318, icon: 'capPer', go: { tab: 'Matrícula' } },
      { label: 'Recaudación del periodo', value: 1840, money: true, icon: 'genCarga', go: { tab: 'Matrícula' } },
      { label: 'Alumnos con descuento', value: 612, icon: 'desc', go: { tab: 'Descuentos' } },
    ],

    meses: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic'],
    mesesLargos: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Setiembre', 'Octubre', 'Noviembre', 'Diciembre'],
    ingresos2026: [210, 265, 452, 398, 371, 356, 342, 468, 405, 382, 366, 214],
    ingresos2025: [196, 240, 418, 366, 349, 330, 318, 431, 372, 350, 338, 296],

    /** [nombre, valor] — el último anillo usa el acento de la institución. */
    embudo: [['1. Leads (CRM)', 1860], ['2. Preinscritos', 742], ['3. Con pago', 521], ['4. Matriculados', 438]],
    embudoColores: ['var(--zg-f1)', 'var(--zg-f2)', 'var(--zg-f3)', 'url(#zgEmbGrad)'],
    embudoPuntos: ['var(--zg-f1)', 'var(--zg-f2)', 'var(--zg-f3)', 'var(--zg-accent)'],

    /** [mes, índice de mes, pagado, pendiente, vencido] */
    pagos: [['Ago', 7, 455, 0, 13], ['Set', 8, 392, 0, 21], ['Oct', 9, 360, 6, 28], ['Nov', 10, 318, 22, 34], ['Dic', 11, 96, 188, 12]],

    deudas: [['Desarrollo de sistemas', 98400], ['Contabilidad', 76200], ['Administración', 64900], ['Marketing', 51300], ['Extensión y talleres', 33800]],

    carreras: ['Todas', 'Desarrollo de sistemas', 'Contabilidad', 'Administración', 'Marketing', 'Extensión y talleres'],
    carreraFactor: [1, 0.287, 0.255, 0.226, 0.162, 0.07],
    carreraOpts: 'Todas=Todas las carreras|Desarrollo de sistemas=Desarrollo de sistemas|Contabilidad=Contabilidad|Administración=Administración|Marketing=Marketing|Extensión y talleres=Extensión y talleres',
    /** Promociones por llenarse: [producto, código de sede, ciclo, secciones, matriculados, capacidad] */
    llenarse: [
      ['CON', 'LCE', 'I', 5, 187, 200],
      ['DSI', 'LCE', 'I', 4, 148, 160],
      ['DSI', 'IND', 'IV', 2, 71, 80],
      ['DSI', 'LCE', 'III', 3, 104, 120],
      ['ADM', 'SJL', 'II', 3, 96, 120],
    ],

    /** [modalidad, matriculados, color] */
    modalidad: [['Presencial', 2791, 'var(--zg-c1)'], ['Semipresencial', 1155, 'var(--zg-c2)'], ['Virtual', 866, 'var(--zg-c3)']],
  };

  /* ---------------------------------------------------------------- */
  /* Reparto por sede                                                   */
  /* ---------------------------------------------------------------- */
  const d = App.data.dashboard;
  const suma = (a) => a.reduce((x, y) => x + y, 0);

  /** Variación determinística (±amp) para que las sedes no sean copias a escala. */
  function vario(clave, i, amp) {
    let h = 17;
    const t = clave + '#' + i;
    for (let k = 0; k < t.length; k++) h = (h * 33 + t.charCodeAt(k)) % 100003;
    return 1 + (((h * 7919) % 2001) / 1000 - 1) * amp;
  }

  /** Reparte un total según pesos; entero: la suma de las partes es exactamente el total. */
  function reparte(total, pesos, entero) {
    const t = suma(pesos);
    const raw = pesos.map((p) => (total * p) / t);
    if (!entero) return raw;
    const out = raw.map(Math.floor);
    const resto = Math.round(total) - suma(out);
    raw.map((v, i) => [v - out[i], i]).sort((a, b) => b[0] - a[0]).slice(0, resto).forEach((x) => { out[x[1]] += 1; });
    return out;
  }

  /** Todas las sedes de una institución con sus indicadores. */
  const cache = {};
  function porSede(inst) {
    if (cache[inst]) return cache[inst];
    const S = App.data.accesos.SEDES[inst];
    const mat = S.map((s) => s[2]);
    const total = suma(mat);
    const esc = total / d.kpis[0].value; // tamaño de la institución respecto de Zegel
    const pesos = (clave, amp, mora) => S.map((s, i) => s[2] * vario(inst + clave, i, amp) * (mora ? s[3] : 1));
    const rep = (v, clave, amp, entero, mora) => reparte(entero ? Math.round(v * esc) : v * esc, pesos(clave, amp, mora), entero);

    const kpi = d.kpis.map((k, i) => (i ? rep(k.value, 'kpi' + i, 0.12, true) : mat));
    const i26 = d.ingresos2026.map((v, m) => rep(v, 'i26' + m, 0.06));
    const i25 = d.ingresos2025.map((v, m) => rep(v, 'i25' + m, 0.06));
    const emb = d.embudo.map((e, i) => rep(e[1], 'emb' + i, 0.06, true));
    const pTot = d.pagos.map((p) => rep(p[2] + p[3] + p[4], 'pag', 0));
    const pPe = d.pagos.map((p) => rep(p[3], 'pag', 0));
    const pVe = d.pagos.map((p) => rep(p[4], 'pag', 0, false, true));
    const deu = d.deudas.map((x, i) => rep(x[1], 'deu' + i, 0.12, false, true));

    // Promociones: las del diseño (trasladadas a las sedes de la institución) y tres más por sede
    const Z = App.data.accesos.SEDES.zegel;
    const llen = S.map(() => []);
    d.llenarse.forEach((r) => {
      const i = Z.findIndex((z) => z[0] === r[1]) % S.length;
      llen[i].push([r[0], r[2], r[3], r[4], r[5]]);
    });
    S.forEach((s, i) => {
      [['ADM', 'V', 2, 80], ['CON', 'VI', 3, 120], ['DSI', 'II', 2, 80]].forEach((b, k) => {
        llen[i].push([b[0], b[1], b[2], Math.round(b[3] * 0.66 * vario(inst + 'llen' + k, i, 0.18)), b[3]]);
      });
    });

    cache[inst] = S.map((s, i) => ({
      nombre: s[1], mat: s[2],
      kpis: kpi.map((k) => k[i]),
      i26: i26.map((m) => m[i]), i25: i25.map((m) => m[i]),
      embudo: emb.map((e) => e[i]),
      pagos: pTot.map((t, m) => [t[i] - pPe[m][i] - pVe[m][i], pPe[m][i], pVe[m][i]]),
      deudas: deu.map((x) => x[i]),
      carreras: reparte(s[2], d.carreraFactor.slice(1).map((f, c) => f * vario(inst + 'car' + c, i, 0.15)), true),
      modalidad: reparte(s[2], d.modalidad.map((m, c) => m[1] * vario(inst + 'mod' + c, i, 0.15)), true),
      llenarse: llen[i].map((r) => ({ code: r[0] + '-2026II-' + s[0] + '-' + r[1], meta: s[1] + ' · ' + r[2] + ' secciones', mat: r[3], cap: r[4] })),
    }));
    return cache[inst];
  }

  /** Indicadores de las sedes pedidas (solo entre las autorizadas para el perfil). */
  d.resumen = function (inst, sedes) {
    const R = porSede(inst).filter((r) => sedes.includes(r.nombre) && App.access.sedes.includes(r.nombre));
    const col = (k) => (R.length ? R[0][k].map((_, i) => suma(R.map((r) => r[k][i]))) : []);
    return {
      sedes: R,
      kpis: col('kpis'), ingresos2026: col('i26'), ingresos2025: col('i25'), embudo: col('embudo'),
      pagos: d.pagos.map((p, m) => [0, 1, 2].map((c) => suma(R.map((r) => r.pagos[m][c])))),
      deudas: col('deudas'), carreras: col('carreras'), modalidad: col('modalidad'),
      llenarse: R.reduce((a, r) => a.concat(r.llenarse), []).sort((a, b) => b.mat / b.cap - a.mat / a.cap).slice(0, 5),
    };
  };
})();
