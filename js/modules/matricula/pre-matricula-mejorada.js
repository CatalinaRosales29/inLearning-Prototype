/**
 * Matrícula › Matrícula Batch · Vista mejorada («Pre - Matrícula Masiva»).
 * Mantiene los campos del sistema actual (división, programa, periodo, producto, semestre,
 * promociones y secciones destino) con la interfaz renovada. Solo se muestra con el modo
 * «Vista mejorada»; la Propuesta UX sigue en pre-matricula.js.
 * En Angular: PreMatriculaMejoradaComponent.
 *
 * Flujo: filtros → Buscar → filas por promoción de origen (marcar + promoción, sección y alumnos destino)
 *        → Grabar → confirmación → pestaña Resultados con el resumen.
 *
 * Estado: pmmDiv, pmmProg, pmmPer, pmmPerOpen, pmmProd, pmmSem, pmmBusq { prod, sem }, pmmTab,
 *         pmmFilas { [id]: { on, dprom, dsec, n } }, pmmConfirm, pmmRes [ … ].
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const store = () => App.ctx.store;
  const num = (n) => Number(n).toLocaleString('en-US');

  const DIVISIONES = 'CARRERA PROFESIONAL=CARRERA PROFESIONAL|FORMACIÓN CONTINUA=FORMACIÓN CONTINUA|CURSOS Y PROGRAMAS=CURSOS Y PROGRAMAS';
  const PROGRAMAS = 'CARRERAS PROFESIONALES=CARRERAS PROFESIONALES|DIPLOMADOS=DIPLOMADOS|PROGRAMAS DE ESPECIALIZACIÓN=PROGRAMAS DE ESPECIALIZACIÓN';
  const PERIODOS = [['2018-II', 'Periodo regular 2018-II'], ['2019-I', 'Periodo regular 2019-I'], ['2019-II', 'Periodo regular 2019-II'], ['2020-I', 'Periodo regular 2020-I']];
  const PRODUCTOS = ['ADMINISTRACION DE NEGOCIOS', 'ADMINISTRACIÓN DE NEGOCIOS BANCARIOS Y FINANCIEROS', 'GESTIÓN DE RECURSOS HUMANOS', 'MARKETING'];
  const SEMESTRES = ['I SEMESTRE', 'II SEMESTRE', 'III SEMESTRE', 'IV SEMESTRE', 'V SEMESTRE', 'VI SEMESTRE'];
  const TODOS = 'Todos';

  /** Promociones de origen con sus secciones (lo que devuelve «Buscar»). */
  const GRUPOS = [
    {
      prom: 'PL.0002.I.2018-II', prod: 'ADMINISTRACION DE NEGOCIOS', sem: 'I SEMESTRE',
      filas: [
        { id: 'f1', sec: 'I.05.2018-II', frec: 'Lun a Vie', hor: '07:00 - 10:15', turno: 'LUNES A VIERNES - MAÑANA', mat: 23, neto: 13 },
        { id: 'f2', sec: 'I.06.2018-II', frec: 'Lun a Vie', hor: '10:20 - 13:35', turno: 'LUNES A VIERNES - MAÑANA', mat: 29, neto: 18 },
        { id: 'f3', sec: 'I.08.2018-II', frec: 'Lun a Vie', hor: '19:00 - 22:15', turno: 'LUNES A VIERNES - NOCHE', mat: 31, neto: 15 },
      ],
    },
  ];
  /** Promociones destino y sus secciones con cupo. */
  const DESTINOS = [
    { id: 'PL.0002.I.2019-I', nombre: 'ADMINISTRACION DE NEGOCIOS' },
    { id: 'PL.0478.I.2019-I', nombre: 'ADMINISTRACIÓN DE NEGOCIOS BANCARIOS Y FINANCIEROS' },
    { id: 'PL.0479.I.2019-I', nombre: 'GESTIÓN DE RECURSOS HUMANOS' },
  ];
  const SECCIONES = ['I.01.2019-I', 'I.02.2019-I', 'I.03.2019-I'];
  const CUPO = 60;
  const destLabel = (d) => d.id + ' - ' + d.nombre;
  const FILA_VACIA = { on: false, dprom: '', dsec: '', n: '' }; // destino elegido en cada fila

  /** Ícono de guardar (no está en la librería de íconos). */
  const ICON_SAVE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M7 3v5h8V3"/><path d="M7 21v-7h10v7"/></svg>';

  function vm(s) {
    const busq = s.pmmBusq || null;
    const grupos = busq ? GRUPOS.filter((g) => (busq.prod === TODOS || g.prod === busq.prod) && (busq.sem === TODOS || g.sem === busq.sem)) : [];
    const filas = s.pmmFilas || {};
    const fila = (id) => Object.assign({}, FILA_VACIA, filas[id]);
    const todas = grupos.reduce((a, g) => a.concat(g.filas.map((f) => Object.assign({ grupo: g }, f, fila(f.id)))), []);
    const marcadas = todas.filter((f) => f.on);
    return {
      div: s.pmmDiv || 'CARRERA PROFESIONAL',
      prog: s.pmmProg || 'CARRERAS PROFESIONALES',
      per: s.pmmPer || '2019-I',
      prod: s.pmmProd || TODOS,
      sem: s.pmmSem || TODOS,
      busq, grupos, fila, todas, marcadas,
      res: s.pmmRes || null,
      tab: s.pmmTab === 'res' && s.pmmRes ? 'res' : 'promo',
    };
  }

  /* ------------------------- Vistas ------------------------- */
  const opts = (fijo, lista) => [{ value: fijo, label: '[' + fijo + ']' }].concat(lista.map((x) => ({ value: x, label: x })));

  function filtros(v) {
    return (
      '<section class="module-card pmm-card" aria-label="Filtros"><div class="pmm-filters">' +
      '<label class="field">División' +
      App.PSelect.render({ id: 'pmm-div', value: v.div, options: App.PSelect.options(DIVISIONES), height: 44, onChange: 'pmm.set:pmmDiv' }) + '</label>' +
      '<label class="field">Programa' +
      App.PSelect.render({ id: 'pmm-prog', value: v.prog, options: App.PSelect.options(PROGRAMAS), height: 44, onChange: 'pmm.set:pmmProg' }) + '</label>' +
      '<div class="field"><label for="pmm-per">Periodo</label><div class="pmm-row">' +
      '<input id="pmm-per" class="input pmm-ro" type="text" value="' + esc(v.per) + '" disabled>' +
      '<button type="button" class="btn btn--medium btn--secondary pmm-btn" data-click="pmm.abrirPer">' + App.icon('search', 16) + 'Periodo</button>' +
      '</div></div>' +
      '<span class="pmm-filters__gap" aria-hidden="true"></span>' +
      '<label class="field">Producto' +
      App.PSelect.render({ id: 'pmm-prod', value: v.prod, options: opts(TODOS, PRODUCTOS), height: 44, onChange: 'pmm.set:pmmProd' }) + '</label>' +
      '<div class="field"><span id="pmm-sem-l">Semestre</span><div class="pmm-row">' +
      '<div class="pmm-row__grow">' +
      App.PSelect.render({ id: 'pmm-sem', value: v.sem, options: opts(TODOS, SEMESTRES), height: 44, onChange: 'pmm.set:pmmSem', ariaLabel: 'Semestre' }) + '</div>' +
      '<button type="button" class="btn btn--medium btn--primary pmm-btn" data-click="pmm.buscar">' + App.icon('search', 16, { stroke: 'var(--color-white)' }) + 'Buscar</button>' +
      '</div></div>' +
      '</div></section>'
    );
  }

  function tabs(v) {
    const t = [['promo', 'Promociones y Secciones', true], ['res', 'Resultados', !!v.res]];
    return (
      '<div class="tabs pmm-tabs" role="tablist" aria-label="Alumnos por matricular">' +
      t.map(([id, label, ok]) => {
        const on = v.tab === id;
        return (
          '<button type="button" role="tab" id="pmm-tab-' + id + '" aria-controls="pmm-panel" aria-selected="' + on + '"' +
          ' class="' + App.cx('tabs__tab', on && 'is-on') + '"' + (ok ? ' data-click="pmm.tab:' + id + '"' : ' disabled aria-disabled="true" title="Disponible después de grabar"') + '>' +
          esc(label) + (id === 'res' && v.res ? '<span class="tabs__count">(' + v.res.filas.length + ')</span>' : '') + '</button>'
        );
      }).join('') +
      '</div>'
    );
  }

  function celdas(f) {
    const d = DESTINOS.find((x) => x.id === f.dprom);
    return (
      '<td class="pmm-td-sel">' +
      App.PSelect.render({
        id: 'pmm-prom-' + f.id, value: f.dprom, placeholder: 'Seleccione promoción', height: 36, onChange: 'pmm.prom:' + f.id, ariaLabel: 'Promoción destino fila ' + f.num,
        options: DESTINOS.map((x) => ({ value: x.id, label: destLabel(x) })),
      }) + '</td>' +
      '<td class="pmm-td-sel">' +
      App.PSelect.render({
        id: 'pmm-sec-' + f.id, value: f.dsec, placeholder: d ? 'Seleccione sección' : '—', height: 36, onChange: 'pmm.sec:' + f.id, disabled: !d, ariaLabel: 'Sección destino',
        options: SECCIONES.map((x) => ({ value: x, label: x + ' [cupo ' + CUPO + ']' })),
      }) + '</td>' +
      '<td class="pmm-td-sel pmm-td-n">' +
      App.PSelect.render({
        id: 'pmm-n-' + f.id, value: f.n === '' ? '' : String(f.n), placeholder: '—', height: 36, onChange: 'pmm.n:' + f.id, disabled: !f.dsec, ariaLabel: 'Alumnos a matricular',
        options: Array.from({ length: CUPO }, (_, i) => ({ value: String(i + 1), label: String(i + 1) })),
      }) + '</td>'
    );
  }

  function promociones(v) {
    if (!v.busq) {
      return '<div class="pmm-empty">' + App.icon('search', 22) + '<span>Selecciona los filtros superiores y haz clic en <strong>Buscar</strong> para listar las promociones y secciones.</span></div>';
    }
    if (!v.grupos.length) {
      return '<div class="pmm-empty">' + App.icon('search', 22) + '<span>No hay promociones para el producto y semestre seleccionados.</span></div>' + pie(v);
    }
    let n = 0;
    return (
      '<div class="pmm-tblwrap"><div class="tbl-scroll"><table class="tbl tbl--compact pmm-tbl"><thead><tr class="tbl__head">' +
      '<th class="pmm-th-num">N.º</th><th class="pmm-th-sec">SECCIÓN ANTERIOR</th><th class="pmm-th-frec">FRECUENCIA ANTERIOR</th>' +
      '<th class="pmm-th-hor">HORARIO ANTERIOR</th><th class="pmm-th-turno">TURNO ANTERIOR</th><th class="pmm-th-num2">MATRICULADOS</th>' +
      '<th class="pmm-th-num2">NETO</th><th class="pmm-th-prom">PROMOCIÓN DESTINO</th><th class="pmm-th-secd">SECCIÓN DESTINO</th><th class="pmm-th-n">ALUMNOS A MATRICULAR</th>' +
      '</tr></thead><tbody>' +
      v.grupos.map((g) =>
        '<tr class="pmm-group"><td colspan="10">Promoción: <strong>' + esc(g.prom + ' - ' + g.prod) + '</strong><span class="pmm-group__sep">|</span>Semestre: <strong>' + esc(g.sem) + '</strong></td></tr>' +
        g.filas.map((base) => {
          n += 1;
          const f = Object.assign({ num: n }, base, v.fila(base.id));
          return (
            '<tr class="' + App.cx('tbl__row pmm-row-f', f.on && 'is-on') + '" data-key="pmm-' + f.id + '">' +
            '<td class="pmm-td-num"><span class="pmm-num">' + App.ui.ckBtn(f.on, { label: 'Marcar fila ' + f.num, click: 'pmm.fila:' + f.id }) + '<span>' + f.num + '</span></span></td>' +
            '<td class="tbl__cell tbl__cell--strong">' + esc(f.sec) + '</td>' +
            '<td class="tbl__cell">' + esc(f.frec) + '</td>' +
            '<td class="tbl__cell tbl__cell--num">' + esc(f.hor) + '</td>' +
            '<td class="tbl__cell tbl__cell--muted" title="' + esc(f.turno) + '">' + esc(f.turno) + '</td>' +
            '<td class="tbl__cell tbl__cell--num pmm-td-r">' + f.mat + '</td>' +
            '<td class="tbl__cell tbl__cell--num pmm-td-r">' + f.neto + '</td>' +
            celdas(f) +
            '</tr>'
          );
        }).join('')
      ).join('') +
      '</tbody></table></div></div>' + pie(v)
    );
  }

  function pie(v) {
    const hay = v.todas.length > 0;
    return (
      '<div class="pmm-foot">' +
      '<button type="button" class="btn btn--medium btn--secondary" ' + (hay ? 'data-click="pmm.marcar"' : 'disabled') + '>' + App.icon('check', 16) + 'Marcar</button>' +
      '<button type="button" class="btn btn--medium btn--secondary" ' + (hay ? 'data-click="pmm.desmarcar"' : 'disabled') + '>' + App.icon('close', 16) + 'Desmarcar</button>' +
      '<button type="button" class="btn btn--medium btn--primary" ' + (hay ? 'data-click="pmm.grabar"' : 'disabled') + '>' + ICON_SAVE + 'Grabar</button>' +
      '<span class="pmm-foot__info">' + v.marcadas.length + ' de ' + v.todas.length + ' filas marcadas</span>' +
      '</div>'
    );
  }

  function resultados(v) {
    const r = v.res;
    const total = r.filas.reduce((a, f) => a + f.matric, 0);
    const proms = new Set(r.filas.map((f) => f.prom)).size;
    const kpi = (label, val) => '<div class="pmm-kpi"><span class="pmm-kpi__label">' + label + '</span><span class="pmm-kpi__value">' + val + '</span></div>';
    return (
      '<div class="pmm-res">' +
      '<div class="pmm-res__head"><span class="pmm-res__ok">' + App.icon('okCircle', 18) + 'Pre - Matrícula masiva generada</span>' +
      '<span class="pmm-res__meta">Periodo ' + esc(r.per) + ' · ' + esc(r.div) + ' · ' + esc(r.prog) + '</span></div>' +
      '<div class="pmm-kpis">' + kpi('Secciones procesadas', num(r.filas.length)) + kpi('Alumnos pre-matriculados', num(total)) + kpi('Promociones destino', num(proms)) + '</div>' +
      '</div>' +
      '<div class="pmm-tblwrap"><div class="tbl-scroll"><table class="tbl tbl--compact pmm-tbl pmm-tbl--res"><thead><tr class="tbl__head">' +
      '<th class="pmm-th-num">N.º</th><th class="pmm-th-sec">SECCIÓN ANTERIOR</th><th>PROMOCIÓN DESTINO</th><th class="pmm-th-secd">SECCIÓN DESTINO</th>' +
      '<th class="pmm-th-num2">SOLICITADOS</th><th class="pmm-th-num3">PRE-MATRICULADOS</th><th class="pmm-th-est">ESTADO</th>' +
      '</tr></thead><tbody>' +
      r.filas.map((f) =>
        '<tr class="tbl__row"><td class="pmm-td-num"><span class="pmm-num pmm-num--plain">' + f.num + '</span></td>' +
        '<td class="tbl__cell tbl__cell--strong">' + esc(f.sec) + '</td>' +
        '<td class="tbl__cell" title="' + esc(f.promLabel) + '">' + esc(f.promLabel) + '</td>' +
        '<td class="tbl__cell">' + esc(f.secDest) + '</td>' +
        '<td class="tbl__cell tbl__cell--num pmm-td-r">' + f.n + '</td>' +
        '<td class="tbl__cell tbl__cell--num pmm-td-r"><strong>' + f.matric + '</strong></td>' +
        '<td class="pmm-td-est"><span class="chip chip--estado chip--ok">' + App.icon('okCircle', 14) + 'Generado</span></td></tr>'
      ).join('') +
      '</tbody></table></div></div>' +
      '<div class="pmm-foot pmm-foot--res"><span class="pmm-foot__info">Se pre-matricula como máximo el neto de cada sección anterior.</span>' +
      '<button type="button" class="btn btn--medium btn--secondary" data-click="pmm.tab:promo">' + App.icon('chevLeft', 15, { sw: 2.2 }) + 'Volver a Promociones y Secciones</button></div>'
    );
  }

  function modales(s, v) {
    if (s.pmmConfirm) {
      return App.ui.dialogo({
        key: 'pmm-confirm', tipo: 'marca', icon: 'question', titulo: 'Generación de Pre - Matrícula masiva.',
        desc: '¿Desea continuar con este proceso?', nota: '',
        no: ['No', 'pmm.no'], si: ['Sí', 'pmm.si'],
      });
    }
    if (s.pmmPerOpen) {
      return (
        '<div class="backdrop" data-key="pmm-per" data-keydown="pmm.perKey"><div class="modal modal--plain pmm-permodal" role="dialog" aria-modal="true" aria-labelledby="pmm-per-t">' +
        '<div class="modal__head"><div class="pmm-permodal__titles"><span id="pmm-per-t" class="modal__title">Seleccionar periodo</span>' +
        '<span class="modal__sub">Elige el periodo de la pre-matrícula.</span></div>' +
        '<button type="button" class="close-btn close-btn--small" title="Cerrar" aria-label="Cerrar" data-click="pmm.cerrarPer">' + App.icon('close', 18) + '</button></div>' +
        '<div class="pmm-permodal__list" role="radiogroup" aria-labelledby="pmm-per-t">' +
        PERIODOS.map(([id, desc], i) => {
          const on = v.per === id;
          return (
            '<button type="button" role="radio" aria-checked="' + on + '"' + (on || (i === 0 && !PERIODOS.some((p) => p[0] === v.per)) ? ' id="pmm-per-on"' : '') +
            ' class="' + App.cx('pmm-peropt', on && 'is-on') + '" data-click="pmm.elegirPer:' + id + '">' + App.ui.radio(on) +
            '<span class="pmm-peropt__text"><strong>' + esc(id) + '</strong><span>' + esc(desc) + '</span></span></button>'
          );
        }).join('') +
        '</div></div></div>'
      );
    }
    return '';
  }

  function render(s) {
    const v = vm(s);
    return (
      '<div data-key="pre-matricula-mejorada">' +
      App.ui.crumbs(['Inicio', 'Matrícula'], 'Matrícula Batch') +
      App.ui.pageHead('Matrícula Batch', 'Selecciona la división, programa, periodo, producto y semestre para asignar promociones, secciones destino y ejecutar la pre-matrícula masiva.') +
      filtros(v) +
      '<section class="module-card pmm-card pmm-card--main" aria-labelledby="pmm-main-t">' +
      '<div class="pmm-head"><span id="pmm-main-t" class="pmm-title">Alumnos por matricular</span></div>' +
      '<div class="pmm-tabsbar">' + tabs(v) + '</div>' +
      '<div id="pmm-panel" role="tabpanel" aria-labelledby="pmm-tab-' + v.tab + '">' + (v.tab === 'res' ? resultados(v) : promociones(v)) + '</div>' +
      '</section>' + modales(s, v) + '</div>'
    );
  }

  /* ------------------------- Acciones ------------------------- */
  const enfocar = (id) => window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
    const el = document.getElementById(id);
    if (el) el.focus();
  }));
  const setFila = (id, patch) => {
    const filas = Object.assign({}, store().get().pmmFilas);
    filas[id] = Object.assign({}, FILA_VACIA, filas[id], patch);
    store().set({ pmmFilas: filas });
  };
  const marcarTodas = (on) => {
    const v = vm(store().get());
    const filas = Object.assign({}, store().get().pmmFilas);
    v.todas.forEach((f) => { filas[f.id] = Object.assign({}, FILA_VACIA, filas[f.id], { on: on }); });
    store().set({ pmmFilas: filas });
  };

  App.actions.register({
    'pmm.set': (ctx) => store().set({ [ctx.arg]: ctx.value }),
    'pmm.abrirPer': () => { store().set({ pmmPerOpen: true }); enfocar('pmm-per-on'); },
    'pmm.cerrarPer': () => store().set({ pmmPerOpen: false }),
    'pmm.perKey': (ctx) => { if (ctx.ev.key === 'Escape') store().set({ pmmPerOpen: false }); },
    'pmm.elegirPer': (ctx) => store().set({ pmmPer: ctx.arg, pmmPerOpen: false }),
    'pmm.buscar': () => {
      const v = vm(store().get());
      store().set({ pmmBusq: { prod: v.prod, sem: v.sem }, pmmFilas: {}, pmmTab: 'promo' });
    },
    'pmm.tab': (ctx) => store().set({ pmmTab: ctx.arg }),
    'pmm.fila': (ctx) => setFila(ctx.arg, { on: !vm(store().get()).fila(ctx.arg).on }),
    // Al elegir promoción se reinicia la sección; al elegir sección se proponen 60 alumnos.
    'pmm.prom': (ctx) => setFila(ctx.arg, { dprom: ctx.value, dsec: '', n: '' }),
    'pmm.sec': (ctx) => setFila(ctx.arg, { dsec: ctx.value, n: CUPO }),
    'pmm.n': (ctx) => setFila(ctx.arg, { n: Number(ctx.value) }),
    'pmm.marcar': () => marcarTodas(true),
    'pmm.desmarcar': () => marcarTodas(false),
    'pmm.grabar': () => {
      const v = vm(store().get());
      if (!v.marcadas.length) return App.feedback.show('error', 'Marca al menos una fila para grabar');
      if (v.marcadas.some((f) => !f.dprom || !f.dsec || !f.n)) {
        return App.feedback.show('error', 'Completa la promoción, la sección y los alumnos de las filas marcadas');
      }
      store().set({ pmmConfirm: true });
    },
    'pmm.no': () => store().set({ pmmConfirm: false }),
    'pmm.si': () => {
      const v = vm(store().get());
      const filas = v.todas.map((f, i) => Object.assign({}, f, { num: i + 1 })).filter((f) => f.on).map((f) => ({
        num: f.num, sec: f.sec, prom: f.dprom, promLabel: destLabel(DESTINOS.find((x) => x.id === f.dprom)), secDest: f.dsec,
        n: f.n, matric: Math.min(f.n, f.neto), // se pre-matricula como máximo el neto de la sección anterior
      }));
      store().set({ pmmConfirm: false, pmmTab: 'res', pmmRes: { per: v.per, div: v.div, prog: v.prog, filas: filas } });
      App.feedback.show('success', 'Pre - Matrícula masiva generada');
    },
  });

  App.preMatriculaMejorada = { render };
})();
