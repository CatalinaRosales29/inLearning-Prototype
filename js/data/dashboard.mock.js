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

    /**
     * prev: valor del periodo anterior (Recaudación se compara con sus ingresos mensuales, ver dashboard.js).
     * mejor: dirección favorable del indicador ('sube' | 'baja'); la flecha y el color responden a ella.
     */
    kpis: [
      { label: 'Estudiantes matriculados', value: 4812, prev: 4521, mejor: 'sube', icon: 'secs', go: { tab: 'Matrícula' } },
      { label: 'Preinscritos por matricular', value: 318, prev: 362, mejor: 'baja', icon: 'capPer', go: { tab: 'Matrícula' } },
      { label: 'Recaudación del periodo', value: 1840, money: true, mejor: 'sube', icon: 'money', go: { tab: 'Matrícula' } },
      { label: 'Alumnos con descuento', value: 612, prev: 548, mejor: 'baja', icon: 'desc', go: { tab: 'Descuentos' } },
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

    /** Cuentas por cobrar: [producto, vencido, por vencer] en soles. */
    deudas: [
      ['Desarrollo de sistemas', 58200, 40200], ['Contabilidad', 43800, 32400], ['Administración', 37100, 27800], ['Marketing', 29500, 21800],
      ['Extensión y talleres', 19400, 14400], ['Gastronomía', 15900, 11700], ['Negocios internacionales', 13600, 10500], ['Diseño gráfico', 11800, 9200],
      ['Administración bancaria', 10100, 7600], ['Recursos humanos', 8300, 6500], ['Hotelería y turismo', 6900, 5200], ['Logística', 5400, 4300],
      ['Diseño de interiores', 4100, 3200], ['Idiomas', 2600, 2100],
    ],

    /** Productos con matrícula: los mismos 14 de `deudas`. */
    carreras: [
      'Todas', 'Desarrollo de sistemas', 'Contabilidad', 'Administración', 'Marketing', 'Extensión y talleres', 'Gastronomía', 'Negocios internacionales',
      'Diseño gráfico', 'Administración bancaria', 'Recursos humanos', 'Hotelería y turismo', 'Logística', 'Diseño de interiores', 'Idiomas',
    ],
    /** Peso de los cuatro productos principales y, al final, del conjunto de los demás. */
    carreraFactor: [0.287, 0.255, 0.226, 0.162, 0.07],
    /** Reparto de ese conjunto, de «Extensión y talleres» a «Idiomas». */
    carreraResto: [24, 17, 13, 11, 9, 8, 6, 5, 4, 3],
    /** Promociones por llenarse: [producto, código de sede, ciclo, secciones, matriculados, capacidad] */
    llenarse: [
      ['CON', 'LCE', 'I', 5, 187, 200],
      ['DSI', 'LCE', 'I', 4, 148, 160],
      ['DSI', 'IND', 'IV', 2, 71, 80],
      ['DSI', 'LCE', 'III', 3, 104, 120],
      ['ADM', 'SJL', 'II', 3, 96, 120],
    ],

    /** [modalidad, matriculados, color] */
    modalidad: [['Presencial', 2791, 'var(--zg-mod-1)'], ['Semipresencial', 1155, 'var(--zg-mod-2)'], ['Virtual', 866, 'var(--zg-mod-3)']],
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

  /**
   * Cruce producto × modalidad de una sede. Cada fila suma los matriculados del producto
   * y cada columna los de la modalidad, para que «Todas» coincida con las demás tarjetas.
   */
  function cruce(filas, columnas, clave) {
    const resto = columnas.slice();
    return filas.map((n, i) => {
      if (i === filas.length - 1) return resto.slice();
      const out = reparte(n, resto.map((r, c) => r * vario(clave + i, c, 0.2)), true);
      // El redondeo o la variación no pueden superar lo que queda en la modalidad.
      out.forEach((v, c) => {
        let sobra = v - resto[c];
        for (let k = 0; sobra > 0 && k < out.length; k++) {
          const cabe = Math.min(sobra, Math.max(0, resto[k] - out[k]));
          out[k] += cabe;
          out[c] -= cabe;
          sobra -= cabe;
        }
      });
      out.forEach((v, c) => { resto[c] -= v; });
      return out;
    });
  }

  /** Matriculados de una sede por producto, en el orden de `carreras`. */
  function productos(inst, mat, i) {
    const grupos = reparte(mat, d.carreraFactor.map((f, c) => f * vario(inst + 'car' + c, i, 0.15)), true);
    const resto = reparte(grupos.pop(), d.carreraResto.map((f, c) => f * vario(inst + 'res' + c, i, 0.15)), true);
    return grupos.concat(resto);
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
    const kpiPrev = d.kpis.map((k, i) => (k.prev ? rep(k.prev, 'kpiP' + i, 0.12, true) : S.map(() => 0)));
    const i26 = d.ingresos2026.map((v, m) => rep(v, 'i26' + m, 0.06));
    const i25 = d.ingresos2025.map((v, m) => rep(v, 'i25' + m, 0.06));
    const emb = d.embudo.map((e, i) => rep(e[1], 'emb' + i, 0.06, true));
    const pTot = d.pagos.map((p) => rep(p[2] + p[3] + p[4], 'pag', 0));
    const pPe = d.pagos.map((p) => rep(p[3], 'pag', 0));
    const pVe = d.pagos.map((p) => rep(p[4], 'pag', 0, false, true));
    const deuVe = d.deudas.map((x, i) => rep(x[1], 'deu' + i, 0.12, true, true));
    const deuPv = d.deudas.map((x, i) => rep(x[2], 'dpv' + i, 0.12, true));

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
      kpis: kpi.map((k) => k[i]), kpisPrev: kpiPrev.map((k) => k[i]),
      i26: i26.map((m) => m[i]), i25: i25.map((m) => m[i]),
      embudo: emb.map((e) => e[i]),
      pagos: pTot.map((t, m) => [t[i] - pPe[m][i] - pVe[m][i], pPe[m][i], pVe[m][i]]),
      deuVencido: deuVe.map((x) => x[i]), deuPorVencer: deuPv.map((x) => x[i]),
      carreras: productos(inst, s[2], i),
      modalidad: reparte(s[2], d.modalidad.map((m, c) => m[1] * vario(inst + 'mod' + c, i, 0.15)), true),
      llenarse: llen[i].map((r) => ({ code: r[0] + '-2026II-' + s[0] + '-' + r[1], meta: s[1] + ' · ' + r[2] + ' secciones', sede: s[1], sec: r[2], mat: r[3], cap: r[4] })),
    }));
    cache[inst].forEach((r) => { r.carrerasMod = cruce(r.carreras, r.modalidad, inst + r.nombre + 'cm'); });
    return cache[inst];
  }

  /** Indicadores de las sedes pedidas (solo entre las autorizadas para el perfil). */
  d.resumen = function (inst, sedes) {
    const R = porSede(inst).filter((r) => sedes.includes(r.nombre) && App.access.sedes.includes(r.nombre));
    const col = (k) => (R.length ? R[0][k].map((_, i) => suma(R.map((r) => r[k][i]))) : []);
    return {
      sedes: R,
      kpis: col('kpis'), kpisPrev: col('kpisPrev'), ingresos2026: col('i26'), ingresos2025: col('i25'), embudo: col('embudo'),
      pagos: d.pagos.map((p, m) => [0, 1, 2].map((c) => suma(R.map((r) => r.pagos[m][c])))),
      deuVencido: col('deuVencido'), deuPorVencer: col('deuPorVencer'), carreras: col('carreras'), modalidad: col('modalidad'),
      /** [producto][modalidad]: matriculados sumados entre las sedes. */
      carrerasMod: d.carreras.slice(1).map((_, p) => d.modalidad.map((_m, m) => suma(R.map((r) => r.carrerasMod[p][m])))),
      llenarse: R.reduce((a, r) => a.concat(r.llenarse), []).sort((a, b) => b.mat / b.cap - a.mat / a.cap).slice(0, 5),
    };
  };
})();
