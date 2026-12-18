/**
 * Matrícula › Generación Carga Hábil · Vista mejorada.
 * Mantiene el flujo y los campos del sistema actual (División, Programa, Periodo, criterios,
 * productos y alumnos) con la interfaz renovada. Solo se muestra con el modo «Vista mejorada»;
 * la Propuesta UX sigue en carga-habil.js.
 * En Angular: CargaHabilMejoradaComponent.
 *
 * Flujo:
 *   Criterios              División + Programa (el Periodo se completa solo) + un criterio → Siguiente.
 *   Datos a Procesar       productos de la División/Programa; ≥ 1 marcado → Siguiente.
 *   Lista de Alumnos       alumnos de los productos marcados (todos marcados al entrar) → Finalizar.
 *   Resultados del proceso confirmar «Finalizar» → procesamiento en vivo (~2 s) → aviso «grabado» →
 *                          al aceptar se muestran Total / Correctos / Errados.
 * Una pestaña se habilita cuando la anterior está completa y ya se llegó a ella con «Siguiente».
 * Las tablas tienen un filtro (embudo) en cada cabecera: texto en las columnas de datos y
 * Todos / Seleccionados / No seleccionados en «Seleccionar».
 *
 * Estado: chmDiv, chmProg, chmInv, chmCrit, chmTab, chmMax, chmSel, chmBy, chmSearch, chmQuery,
 *         chmUnsel, chmConfirm, chmRun { ids, done, total }, chmAviso, chmResumen, chmFlt { 'p.cod': '', …, 'r.est': 'todos' }, chmFOpen, pg.chmStu, pg.chmRes.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const store = () => App.ctx.store;
  const num = (n) => Number(n).toLocaleString('en-US');
  const norm = (t) => App.format.norm(String(t || '').trim());

  const DIVISIONES = 'CARRERA PROFESIONAL=CARRERA PROFESIONAL|FORMACIÓN CONTINUA=FORMACIÓN CONTINUA|CURSOS Y PROGRAMAS=CURSOS Y PROGRAMAS';
  const PROGRAMAS = 'CARRERAS PROFESIONALES=CARRERAS PROFESIONALES|DIPLOMADOS=DIPLOMADOS|PROGRAMAS DE ESPECIALIZACIÓN=PROGRAMAS DE ESPECIALIZACIÓN|CURSOS DE EXTENSIÓN=CURSOS DE EXTENSIÓN';
  /** Periodo que el sistema asigna al elegir División y Programa. */
  const PERIODO = '2019-I';

  const TABS = [
    ['criterios', 'Criterios'],
    ['datos', 'Datos a Procesar'],
    ['alumnos', 'Lista de Alumnos'],
    ['resultados', 'Resultados del proceso'],
  ];
  const CRITERIOS = [
    ['producto', 'Por producto'],
    ['regular', 'Por alumno regular'],
    ['convalidacion', 'Por convalidación alumno ingresante'],
    ['traslado', 'Por traslado de sedes'],
    ['cambio', 'Por Cambio de Carrera o Currícula'],
    ['reingreso', 'Por Reingresos'],
    ['condicion', 'Cálculo del Tipo de Condición Final del Alumno'],
  ];
  /** Productos registrados (los mismos para cualquier División/Programa en el prototipo) y su número de alumnos. */
  const PRODUCTOS = [
    ['0002', 'ADMINISTRACION DE NEGOCIOS', 18],
    ['0478', 'ADMINISTRACIÓN DE NEGOCIOS BANCARIOS Y FINANCIEROS', 42],
    ['0007', 'ADMINISTRACIÓN DE NEGOCIOS INTERNACIONALES', 55],
    ['0416', 'ADMINISTRACIÓN EMPRESARIAL', 38],
    ['0013', 'ADMINISTRACIÓN LOGÍSTICA', 47],
    ['0015', 'ADMINISTRACIÓN TURÍSTICA', 29],
    ['0415', 'ADMINISTRACIÓN Y CONTABILIDAD', 51],
    ['0600', 'DE ADMINISTRACIÓN DE EMPRESAS', 44],
    ['0602', 'DE ADMINISTRACIÓN DE NEGOCIOS INTERNACIONALES', 36],
    ['0606', 'DE CONTABILIDAD', 61],
    ['0608', 'DE DESARROLLO DE SISTEMAS DE INFORMACIÓN CON MENCIÓN EN...', 58],
    ['0604', 'DE GESTIÓN DE LOGÍSTICA', 49],
    ['0603', 'DE MARKETING', 40],
    ['0417', 'DESARROLLO DE SOFTWARE E INTELIGENCIA DE NEGOCIOS', 53],
    ['0479', 'GESTIÓN DE RECURSOS HUMANOS', 63],
    ['0008', 'MARKETING', 52],
  ]; // 736 alumnos en total

  /* ------------------------- Alumnos (demo) ------------------------- */
  const BASE_0002 = [
    ['I.06.2018-II', 'PL75346435', 'TARAZONA VEAS LISSET ESTHER'],
    ['I.06.2018-II', 'PL48238253', 'MARTINEZ VASQUEZ LIZETH ANGELA'],
    ['I.06.2018-II', 'PL76211937', 'NUÑEZ MEDINA OSCAR MIGUEL'],
    ['VI.03.2018-II', 'PL43738745', 'MALQUI FLORES ROSANGELA'],
    ['VI.01.2018-II', 'PL46609715', 'CAMPOS SARAVIA ANDRES DE LOS SANTOS'],
    ['I.05.2018-II', 'PL74589016', 'SAYAN REY FLAVIO RENATO'],
    ['I.08.2018-II', 'PL73223720', 'MONTES PRINCIPE JAIR LORENZO'],
    ['I.08.2018-II', 'PL72776238', 'PACAHUALA MOLLO LUCIA ALEJANDRA'],
  ];
  const APELLIDOS = ['QUISPE', 'FLORES', 'RAMOS', 'GARCIA', 'MENDOZA', 'HUAMAN', 'TORRES', 'ROJAS', 'CASTILLO', 'CHAVEZ', 'VARGAS', 'ESPINOZA', 'SALAZAR', 'PAREDES', 'GUTIERREZ', 'CORDOVA', 'VILLANUEVA', 'AGUILAR', 'LEON', 'MEDINA', 'SANCHEZ', 'DIAZ', 'RIVERA', 'CRUZ', 'HUAMANI', 'PALACIOS', 'ZAPATA', 'ORTIZ'];
  const NOMBRES = ['MARIA', 'JOSE', 'LUIS', 'ANA', 'CARLOS', 'ROSA', 'JORGE', 'LUCIA', 'DIEGO', 'CARMEN', 'MIGUEL', 'SOFIA', 'JUAN', 'VALERIA', 'PEDRO', 'CAMILA', 'RENZO', 'ANDREA', 'KEVIN', 'FIORELLA', 'BRUNO', 'XIMENA', 'ALONSO', 'GABRIELA'];
  const ROMANOS = ['I', 'II', 'III', 'IV', 'V', 'VI'];
  /** Únicos registros correctos del proceso (producto 0002, después de BASE_0002). */
  const OK_0002 = ['PONCE DE LA TORRE JOHN ALEXIS', 'ISLA ALMONACID CHRISTIAN JOHAN', 'TENICELA CARDENAS CARLOS EDUARDO'];
  const OBS_KO = [
    'Tiene notas pendientes de registro en el periodo anterior',
    'Curso prerrequisito con nota pendiente',
    'Notas pendientes de cierre de acta',
    'Tiene notas pendientes en cursos convalidados',
    'Nota pendiente en curso de ciclo anterior',
  ];

  /** Alumnos de todos los productos, generados una sola vez con una semilla fija. */
  const ALUMNOS = (function () {
    let seed = 20190101;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    const pick = (a) => a[Math.floor(rnd() * a.length)];
    const out = [];
    PRODUCTOS.forEach(([cod, nom, total]) => {
      const base = cod === '0002' ? BASE_0002 : [];
      for (let i = 0; i < total; i++) {
        const b = base[i] || [
          pick(ROMANOS) + '.0' + (1 + Math.floor(rnd() * 8)) + '.2018-II',
          'PL' + String(40000000 + Math.floor(rnd() * 39999999)),
          pick(APELLIDOS) + ' ' + pick(APELLIDOS) + ' ' + pick(NOMBRES) + ' ' + pick(NOMBRES),
        ];
        const okNom = cod === '0002' ? OK_0002[i - BASE_0002.length] : null;
        out.push({
          id: cod + '-' + i, pcod: cod, pnom: nom, sec: b[0], cod: b[1], nom: okNom || b[2],
          // Resultado del proceso: solo los egresados de OK_0002 quedan correctos.
          est: okNom ? 'OK' : 'KO',
          obs: okNom ? 'Egresado: carga hábil generada correctamente' : OBS_KO[Math.floor(rnd() * OBS_KO.length)],
        });
      }
    });
    return out;
  })();
  const POR_ID = ALUMNOS.reduce((o, a) => Object.assign(o, { [a.id]: a }), {});

  /* ------------------------- Filtros de cabecera ------------------------- */
  /** Columnas con filtro de opciones (el resto filtra por texto). */
  const OPC = {
    sel: [['todos', 'Todos'], ['sel', 'Seleccionados'], ['nosel', 'No seleccionados']],
    est: [['todos', 'Todos'], ['OK', 'OK'], ['KO', 'KO']],
  };
  const COLS_R = [
    ['prod', 'PRODUCTO', (a) => a.pcod + ' ' + a.pnom],
    ['cod', 'CÓDIGO', (a) => a.cod],
    ['nom', 'ALUMNO', (a) => a.nom],
    ['obs', 'OBSERVACIÓN', (a) => a.obs],
  ];
  const COLS_P = [['cod', 'CÓDIGO PRODUCTO', (p) => p[0]], ['nom', 'NOMBRE PRODUCTO', (p) => p[1]]];
  const COLS_A = [
    ['pcod', 'CÓDIGO PRODUCTO', (a) => a.pcod],
    ['pnom', 'NOMBRE PRODUCTO', (a) => a.pnom],
    ['sec', 'SECCIÓN', (a) => a.sec],
    ['cod', 'CÓDIGO ALUM', (a) => a.cod],
    ['nom', 'APELLIDOS Y NOMBRES', (a) => a.nom],
  ];

  /** Aplica los filtros de texto de las columnas y el de selección. */
  function filtrar(rows, cols, flt, t, isSel) {
    return rows.filter((r) => {
      const okTxt = cols.every(([k, , get]) => {
        const q = norm(flt[t + '.' + k]);
        return !q || norm(get(r)).includes(q);
      });
      const modo = flt[t + '.sel'] || 'todos';
      return okTxt && (modo === 'todos' || (modo === 'sel') === isSel(r));
    });
  }

  /** Cabecera con su embudo; el panel se abre debajo del embudo. */
  function th(s, t, col, label, cls) {
    const id = t + '.' + col;
    const flt = s.chmFlt || {};
    const opts = OPC[col];
    const val = flt[id] || (opts ? 'todos' : '');
    const activo = opts ? val !== 'todos' : !!val.trim();
    const abierto = s.chmFOpen === id;
    let pop = '';
    if (abierto) {
      pop = opts
        ? '<div class="' + App.cx('chm-fpop chm-fpop--opts', col === 'sel' && 'chm-fpop--end') + '" role="menu" aria-label="Filtrar ' + esc(label) + '">' +
          opts.map(([v, l]) =>
            '<button type="button" role="menuitemradio" aria-checked="' + (val === v) + '" class="' + App.cx('chm-fpop__opt', val === v && 'is-on') + '" data-click="chm.fSel:' + id + '|' + v + '">' +
            App.ui.radio(val === v) + esc(l) + '</button>'
          ).join('') + '</div>'
        : '<div class="chm-fpop" role="dialog" aria-label="Filtrar ' + esc(label) + '">' +
          '<input id="chm-f-' + t + '-' + col + '" class="input chm-fpop__input" type="text" autocomplete="off" placeholder="Contiene…" value="' + esc(val) + '"' +
          ' data-input="chm.fText:' + id + '" data-keydown="chm.fKey">' +
          '<div class="chm-fpop__foot">' + (val ? '<button type="button" class="link-btn" data-click="chm.fClear:' + id + '">Limpiar</button>' : '<span></span>') +
          '<button type="button" class="btn btn--primary btn--sm" data-click="chm.fClose">Aplicar</button></div></div>';
    }
    return (
      '<th class="' + App.cx('chm-th', cls) + '"><span class="chm-th__in">' + esc(label) +
      '<button type="button" class="' + App.cx('chm-fbtn', activo && 'is-active', abierto && 'is-open') + '" aria-label="Filtrar ' + esc(label) + '" aria-expanded="' + abierto + '"' +
      ' title="Filtrar" data-click="chm.fOpen:' + id + '">' + App.icon('filter', 12) + '</button></span>' + pop + '</th>'
    );
  }

  /* ------------------------- Modelo de vista ------------------------- */
  const tabIdx = (id) => TABS.findIndex((t) => t[0] === id);

  function vm(s) {
    const div = s.chmDiv || '';
    const prog = s.chmProg || '';
    const crit = s.chmCrit || '';
    const sel = s.chmSel || [];
    const unsel = s.chmUnsel || {};
    const flt = s.chmFlt || {};
    const by = s.chmBy || 'codigo';
    const q = norm(s.chmQuery);
    const buscados = q ? PRODUCTOS.filter((p) => norm(by === 'codigo' ? p[0] : p[1]).includes(q)) : PRODUCTOS;
    const list = filtrar(buscados, COLS_P, flt, 'p', (p) => sel.includes(p[0]));
    const pool = ALUMNOS.filter((a) => sel.includes(a.pcod));
    const stu = filtrar(pool, COLS_A, flt, 'a', (a) => !unsel[a.id]);
    const stuSel = pool.filter((a) => !unsel[a.id]).length;
    const critOk = !!(div && prog && crit);
    const datosOk = sel.length > 0;
    const max = s.chmMax || 0;
    // Pestaña alcanzable: se llegó a ella y las anteriores siguen completas.
    // Proceso: registros ya procesados, en el orden de ejecución.
    const run = s.chmRun || null;
    const running = !!(run && run.done < run.total);
    const hechos = run ? run.ids.slice(0, run.done).map((id) => POR_ID[id]) : [];
    const res = filtrar(hechos, COLS_R, flt, 'r', () => true).filter((a) => (flt['r.est'] || 'todos') === 'todos' || a.est === flt['r.est']);
    const nOk = hechos.filter((a) => a.est === 'OK').length;
    // Mientras corre el proceso no se cambia de pestaña.
    const reach = (i) => !running ? i === 0 || (i <= max && critOk && (i < 2 || datosOk) && (i < 3 || !!run)) : i === 3;
    let tab = tabIdx(s.chmTab || 'criterios');
    if (!reach(tab)) tab = running ? 3 : 0;
    const pgOf = (k) => Object.assign({ page: 1, size: 10 }, s.pg && s.pg[k]);
    return {
      div, prog, crit, sel, unsel, by, list, pool, stu, stuSel, critOk, datosOk, reach, tab,
      run, running, hechos, res, nOk, resumen: !!s.chmResumen,
      per: div && prog ? PERIODO : '',
      inv: !!s.chmInv,
      search: s.chmSearch || '',
      pg: pgOf('chmStu'),
      pgRes: pgOf('chmRes'),
    };
  }

  /* ------------------------- Vistas ------------------------- */
  function filtros(v) {
    const lleno = !!v.per;
    return (
      '<section class="module-card chm-card" aria-label="Filtros principales"><div class="chm-filters">' +
      '<label class="field">División' +
      App.PSelect.render({ id: 'chm-div', value: v.div, placeholder: 'Seleccione división', options: App.PSelect.options(DIVISIONES), height: 44, onChange: 'chm.div', disabled: v.running }) +
      '</label>' +
      '<label class="field">Programa' +
      App.PSelect.render({ id: 'chm-prog', value: v.prog, placeholder: 'Seleccione programa', options: App.PSelect.options(PROGRAMAS), height: 44, onChange: 'chm.prog', disabled: v.running }) +
      '</label>' +
      '<div class="field chm-per"><label for="chm-per">Periodo</label><div class="chm-per__row">' +
      '<input id="chm-per" class="input chm-per__input" type="text" value="' + esc(v.per) + '" disabled aria-describedby="chm-per-h"' +
      ' title="El sistema define el periodo automáticamente">' +
      '<button type="button" class="btn btn--secondary chm-per__btn" aria-label="Consultar periodo" title="Consultar periodo"' +
      (lleno && !v.running ? ' data-click="chm.periodo"' : ' disabled') + '>' + App.icon('calendar', 18) + '</button></div>' +
      '<span id="chm-per-h" class="chm-per__hint">' + (lleno ? 'Definido automáticamente por el sistema' : 'Se completa al elegir División y Programa') + '</span>' +
      '</div></div></section>'
    );
  }

  function tabs(v) {
    return (
      '<div class="tabs chm-tabs" role="tablist" aria-label="Proceso de carga hábil">' +
      TABS.map(([id, label], i) => {
        const on = v.tab === i;
        const ok = v.reach(i);
        return (
          '<button type="button" role="tab" id="chm-tab-' + id + '" aria-controls="chm-panel" aria-selected="' + on + '"' +
          ' class="' + App.cx('tabs__tab', on && 'is-on') + '"' + (ok ? ' data-click="chm.tab:' + id + '"' : ' disabled aria-disabled="true"') + '>' +
          esc(label) + '</button>'
        );
      }).join('') +
      '</div>'
    );
  }

  const btn = (cls, label, action, enabled, iconL, iconR) =>
    '<button type="button" class="btn ' + cls + '" ' + (enabled ? 'data-click="' + action + '"' : 'disabled aria-disabled="true"') + '>' +
    (iconL || '') + label + (iconR || '') + '</button>';
  const btnNext = (enabled) => btn('btn--primary', 'Siguiente', 'chm.next', enabled, '', App.icon('arrowRight', 16));
  const btnPrev = btn('btn--secondary', 'Anterior', 'chm.prev', true, App.icon('chevLeft', 15, { sw: 2.2 }));
  const markAll = (on, action, enabled) =>
    '<button type="button" role="checkbox" class="check-toggle chm-markall" aria-checked="' + on + '"' + (enabled ? ' data-click="' + action + '"' : ' disabled') + '>' +
    App.ui.ck(on) + 'Marcar todos</button>';
  const scrim = (s) => (s.chmFOpen ? '<div class="chm-scrim" data-click="chm.fClose"></div>' : '');

  function criterios(v) {
    const falta = !v.div || !v.prog ? 'Seleccione la División y el Programa.' : !v.crit ? 'Seleccione un criterio para continuar.' : '';
    return (
      '<div class="chm-body">' +
      '<p class="chm-lead" id="chm-crit-t">Seleccione la forma como se ejecutará el proceso:</p>' +
      '<button type="button" role="checkbox" class="check-toggle chm-inv" aria-checked="' + v.inv + '" data-click="chm.inv">' +
      App.ui.ck(v.inv) + 'Solo Invictos</button>' +
      '<div class="chm-radios" role="radiogroup" aria-labelledby="chm-crit-t">' +
      CRITERIOS.map(([id, label]) => {
        const on = v.crit === id;
        return (
          '<button type="button" role="radio" aria-checked="' + on + '" class="' + App.cx('chm-radio', on && 'is-on') + '" data-click="chm.crit:' + id + '">' +
          App.ui.radio(on) + '<span>' + esc(label) + '</span></button>'
        );
      }).join('') +
      '</div></div>' +
      '<div class="chm-foot">' + (falta ? '<span class="chm-foot__info">' + esc(falta) + '</span>' : '') +
      '<div class="chm-foot__actions">' + btnNext(v.critOk) + '</div></div>'
    );
  }

  function datos(s, v) {
    const todos = v.list.length > 0 && v.list.every((p) => v.sel.includes(p[0]));
    return (
      '<div class="chm-search">' +
      '<label class="field chm-search__by">Buscar por' +
      App.PSelect.render({ id: 'chm-by', value: v.by, options: App.PSelect.options('codigo=Código Producto|nombre=Nombre Producto'), height: 40, onChange: 'chm.by' }) +
      '</label>' +
      '<label class="field chm-search__txt">Texto de búsqueda' +
      '<input class="input chm-search__input" type="text" autocomplete="off" value="' + esc(v.search) + '"' +
      ' placeholder="' + (v.by === 'codigo' ? 'Ej. 0002' : 'Ej. Marketing') + '" data-input="chm.searchInput" data-keydown="chm.searchKey"></label>' +
      '<div class="chm-search__btns">' +
      '<button type="button" class="btn btn--secondary" data-click="chm.search">' + App.icon('search', 16) + 'Buscar</button>' +
      '<button type="button" class="btn btn--secondary" data-click="chm.all">' + App.icon('list', 16) + 'Todos</button>' +
      '</div></div>' +
      '<div class="chm-sub"><span class="chm-sub__title">Productos matriculados</span>' +
      '<span class="chm-count">' + num(v.sel.length) + (v.sel.length === 1 ? ' producto seleccionado' : ' productos seleccionados') + '</span></div>' +
      scrim(s) +
      '<div class="chm-tblwrap"><table class="tbl tbl--compact chm-tbl"><thead><tr class="tbl__head">' +
      th(s, 'p', 'cod', 'CÓDIGO PRODUCTO', 'chm-th-cod') + th(s, 'p', 'nom', 'NOMBRE PRODUCTO') + th(s, 'p', 'sel', 'SELECCIONAR', 'chm-th-sel') +
      '</tr></thead><tbody>' +
      v.list.map(([cod, nom]) => {
        const on = v.sel.includes(cod);
        return (
          '<tr class="' + App.cx('tbl__row tbl__row--hover tbl__row--click', on && 'is-on') + '" data-key="chm-p-' + cod + '" data-click="chm.prod:' + cod + '">' +
          '<td class="tbl__cell tbl__cell--strong chm-td-cod">' + cod + '</td>' +
          '<td class="tbl__cell" title="' + esc(nom) + '">' + esc(nom) + '</td>' +
          '<td class="chm-td-sel">' + App.ui.ck(on) + '</td></tr>'
        );
      }).join('') +
      '</tbody></table>' +
      (v.list.length ? '' : '<div class="empty-state empty-state--sm">No hay productos con estos filtros.</div>') +
      '</div>' +
      '<div class="chm-foot"><span class="chm-foot__info"># Registros: ' + num(v.list.length) + '</span>' +
      '<div class="chm-foot__actions">' + markAll(todos, 'chm.markAll', v.list.length > 0) + btnPrev + btnNext(v.datosOk) + '</div></div>'
    );
  }

  function alumnos(s, v) {
    const todos = v.stu.length > 0 && v.stu.every((a) => !v.unsel[a.id]);
    const paged = App.Paginator.slice({ pg: { chmStu: v.pg } }, 'chmStu', v.stu, 'alumnos');
    const hay = v.stuSel > 0;
    return (
      '<div class="chm-sub chm-sub--top"><span class="chm-sub__title">Alumnos matriculados</span>' +
      '<span class="chm-count">' + num(v.stuSel) + ' de ' + num(v.pool.length) + ' alumnos seleccionados</span></div>' +
      scrim(s) +
      '<div class="chm-tblwrap"><table class="tbl tbl--compact chm-tbl chm-tbl--stu"><thead><tr class="tbl__head">' +
      th(s, 'a', 'pcod', 'CÓDIGO PRODUCTO', 'chm-th-cod') + th(s, 'a', 'pnom', 'NOMBRE PRODUCTO', 'chm-th-pnom') +
      th(s, 'a', 'sec', 'SECCIÓN', 'chm-th-secc') + th(s, 'a', 'cod', 'CÓDIGO ALUM', 'chm-th-alum') +
      th(s, 'a', 'nom', 'APELLIDOS Y NOMBRES') + th(s, 'a', 'sel', 'SELECCIONAR', 'chm-th-sel') +
      '</tr></thead><tbody>' +
      paged.rows.map((a) => {
        const on = !v.unsel[a.id];
        return (
          '<tr class="' + App.cx('tbl__row tbl__row--hover tbl__row--click', on && 'is-on') + '" data-key="chm-a-' + a.id + '" data-click="chm.stu:' + a.id + '">' +
          '<td class="tbl__cell tbl__cell--strong chm-td-cod">' + a.pcod + '</td>' +
          '<td class="tbl__cell tbl__cell--muted" title="' + esc(a.pnom) + '">' + esc(a.pnom) + '</td>' +
          '<td class="tbl__cell tbl__cell--num">' + esc(a.sec) + '</td>' +
          '<td class="tbl__cell tbl__cell--num">' + esc(a.cod) + '</td>' +
          '<td class="tbl__cell" title="' + esc(a.nom) + '">' + esc(a.nom) + '</td>' +
          '<td class="chm-td-sel">' + App.ui.ck(on) + '</td></tr>'
        );
      }).join('') +
      '</tbody></table>' +
      (v.stu.length ? '' : '<div class="empty-state empty-state--sm">No hay alumnos con estos filtros.</div>') +
      '</div>' +
      App.Paginator.render(paged.pager) +
      '<div class="chm-foot"><span class="chm-foot__info chm-foot__info--strong"># Registros: ' + num(v.stu.length) + '</span>' +
      '<div class="chm-foot__actions">' + markAll(todos, 'chm.markAllStu', v.stu.length > 0) +
      btn('btn--secondary', 'Interfase Finalizar', 'chm.interfase', hay) + btnPrev +
      btn('btn--primary', 'Finalizar', 'chm.ask', hay) + '</div></div>'
    );
  }

  /** Resultados del proceso: tabla en vivo, barra de avance y resumen (tras aceptar el aviso). */
  function resultados(s, v) {
    const run = v.run || { done: 0, total: 0 };
    const pct = run.total ? Math.round((run.done / run.total) * 100) : 0;
    const paged = App.Paginator.slice({ pg: { chmRes: v.pgRes } }, 'chmRes', v.res, 'registros');
    const stat = (label, n, k) =>
      '<div class="' + App.cx('chm-stat', k && 'chm-stat--' + k) + '"><span class="chm-stat__label">' + label + '</span>' +
      '<span class="chm-stat__value">' + (v.resumen ? num(n) : '–') + '</span></div>';
    return (
      '<div class="chm-sub chm-sub--top"><span class="chm-sub__title">Resultados del proceso</span>' +
      '<span class="chm-count">' + (v.running ? 'Procesando…' : v.resumen ? 'Proceso finalizado' : 'Grabando…') + '</span></div>' +
      scrim(s) +
      '<div class="chm-tblwrap"><table class="tbl tbl--compact chm-tbl chm-tbl--res"><thead><tr class="tbl__head">' +
      th(s, 'r', 'prod', 'PRODUCTO', 'chm-th-prod') + th(s, 'r', 'cod', 'CÓDIGO', 'chm-th-alum') + th(s, 'r', 'nom', 'ALUMNO', 'chm-th-anom') +
      th(s, 'r', 'est', 'ESTADO', 'chm-th-est') + th(s, 'r', 'obs', 'OBSERVACIÓN') +
      '</tr></thead><tbody>' +
      paged.rows.map((a) =>
        '<tr class="tbl__row" data-key="chm-r-' + a.id + '">' +
        '<td class="tbl__cell tbl__cell--muted chm-td-cod" title="' + esc(a.pcod + ' ' + a.pnom) + '"><strong class="chm-td-pcod">' + a.pcod + '</strong> ' + esc(a.pnom) + '</td>' +
        '<td class="tbl__cell tbl__cell--num">' + esc(a.cod) + '</td>' +
        '<td class="tbl__cell" title="' + esc(a.nom) + '">' + esc(a.nom) + '</td>' +
        '<td class="chm-td-est"><span class="' + App.cx('chip chip--estado', a.est === 'OK' ? 'chip--ok' : 'chip--ko') + '">' + a.est + '</span></td>' +
        '<td class="tbl__cell chm-td-obs" title="' + esc(a.obs) + '">' + esc(a.obs) + '</td></tr>'
      ).join('') +
      '</tbody></table>' +
      (v.res.length ? '' : '<div class="empty-state empty-state--sm">' + (v.hechos.length ? 'No hay registros con estos filtros.' : 'Iniciando el proceso…') + '</div>') +
      '</div>' +
      App.Paginator.render(paged.pager) +
      '<div class="chm-run">' +
      '<div class="chm-run__bar"><span class="chm-progress" role="progressbar" aria-label="Avance del proceso" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '">' +
      '<span class="chm-progress__fill" style="width:' + pct + '%"></span></span>' +
      '<span class="chm-run__meta" aria-live="polite"># Registros: <strong>' + num(run.done) + '</strong><span class="chm-run__sep"></span>Avance: <strong>' + pct + ' %</strong></span></div>' +
      '<div class="chm-stats">' + stat('Total', v.hechos.length) + stat('Correctos', v.nOk, 'ok') + stat('Errados', v.hechos.length - v.nOk, 'ko') + '</div>' +
      '</div>' +
      '<div class="chm-foot"><div class="chm-foot__actions">' + btn('btn--secondary', 'Anterior', 'chm.prev', !v.running && !s.chmAviso, App.icon('chevLeft', 15, { sw: 2.2 })) + '</div></div>'
    );
  }

  /** Confirmación antes de ejecutar y aviso al terminar. */
  function dialogos(s, v) {
    if (s.chmConfirm) {
      return App.ui.dialogo({
        key: 'chm-confirm', tipo: 'marca', icon: 'question', titulo: '¿Está seguro de ejecutar el proceso de la carga hábil?',
        desc: '<strong>' + num(v.stuSel) + ' alumnos</strong> de ' + v.sel.length + (v.sel.length === 1 ? ' producto' : ' productos'),
        nota: 'Esto puede tardar algunos segundos.',
        no: ['No', 'chm.cancelRun'], si: ['Sí', 'chm.startRun'],
      });
    }
    if (s.chmAviso) {
      return (
        '<div class="backdrop" data-key="chm-aviso"><div class="confirm confirm--marca chm-dlg" role="alertdialog" aria-modal="true" aria-labelledby="chm-aviso-t">' +
        '<span class="confirm__icon">' + App.icon('info', 28) + '</span>' +
        '<span id="chm-aviso-t" class="confirm__title chm-dlg__msg">El registro ha sido grabado satisfactoriamente.</span>' +
        '<div class="confirm__actions chm-dlg__actions"><button type="button" id="chm-aviso-ok" class="btn btn--primary" data-click="chm.aceptar">Aceptar</button></div>' +
        '</div></div>'
      );
    }
    return '';
  }

  function render(s) {
    const v = vm(s);
    const t = TABS[v.tab];
    const body = v.tab === 0 ? criterios(v) : v.tab === 1 ? datos(s, v) : v.tab === 2 ? alumnos(s, v) : resultados(s, v);
    return (
      '<div data-key="carga-habil-mejorada">' +
      App.ui.crumbs(['Matrícula'], 'Generación Carga Hábil') +
      App.ui.pageHead('Proceso Carga Hábil', 'Configura los parámetros y criterios para ejecutar la generación de carga hábil por periodo.') +
      filtros(v) +
      '<section class="module-card chm-card chm-card--main">' +
      '<div class="chm-tabsbar">' + tabs(v) + '</div>' +
      '<div id="chm-panel" role="tabpanel" aria-labelledby="chm-tab-' + t[0] + '">' + body + '</div>' +
      '</section>' + dialogos(s, v) + '</div>'
    );
  }

  /* ------------------------- Acciones ------------------------- */
  const pg1 = () => ({ pg: Object.assign({}, store().get().pg, { chmStu: { page: 1, size: vm(store().get()).pg.size } }) });
  /** Cambiar los productos invalida la lista de alumnos y el resultado. */
  const nuevaLista = () => Object.assign({ chmUnsel: {}, chmRun: null, chmResumen: false, chmAviso: false }, pg1());
  /** Conserva solo los filtros de cabecera de una tabla ('p' productos, 'a' alumnos). */
  const soloFiltros = (t) => {
    const f = store().get().chmFlt || {};
    return Object.keys(f).filter((k) => k.indexOf(t + '.') === 0).reduce((o, k) => Object.assign(o, { [k]: f[k] }), {});
  };
  /** Cambiar División o Programa cambia los productos: se reinicia lo hecho en las pestañas siguientes. */
  const reinicio = () => ({ chmSel: [], chmMax: 0, chmTab: 'criterios', chmSearch: '', chmQuery: '', chmUnsel: {}, chmRun: null, chmResumen: false, chmAviso: false, chmFlt: {}, chmFOpen: null });
  const ir = (i) => store().set({ chmTab: TABS[i][0], chmMax: Math.max(store().get().chmMax || 0, i), chmFOpen: null });
  const setFlt = (id, val) => store().set(Object.assign({ chmFlt: Object.assign({}, store().get().chmFlt, { [id]: val }) }, id[0] === 'a' ? pg1() : id[0] === 'r' ? { pg: Object.assign({}, store().get().pg, { chmRes: { page: 1, size: vm(store().get()).pgRes.size } }) } : {}));

  /** Procesamiento simulado: unos 2 segundos de 0 % a 100 %; al terminar se abre el aviso. */
  let timer = null;
  function iniciar() {
    const v = vm(store().get());
    const ids = v.pool.filter((a) => !v.unsel[a.id]).map((a) => a.id);
    if (!ids.length) return;
    clearInterval(timer);
    store().set({
      chmConfirm: false, chmAviso: false, chmResumen: false, chmTab: 'resultados', chmMax: 3, chmFOpen: null,
      chmRun: { ids: ids, done: 0, total: ids.length },
      pg: Object.assign({}, store().get().pg, { chmRes: { page: 1, size: v.pgRes.size } }),
    });
    const pasos = 40; // 40 × 50 ms ≈ 2 s
    const inc = Math.max(1, Math.ceil(ids.length / pasos));
    timer = setInterval(() => {
      const r = store().get().chmRun;
      if (!r) return clearInterval(timer);
      const done = Math.min(r.total, r.done + inc);
      const patch = { chmRun: Object.assign({}, r, { done: done }) };
      if (done >= r.total) {
        clearInterval(timer);
        patch.chmAviso = true;
        window.setTimeout(() => { const b = document.getElementById('chm-aviso-ok'); if (b) b.focus(); }, 80);
      }
      store().set(patch);
    }, 50);
  }

  App.actions.register({
    'chm.div': (ctx) => {
      if (ctx.value !== store().get().chmDiv) store().set(Object.assign({ chmDiv: ctx.value }, reinicio()));
    },
    'chm.prog': (ctx) => {
      if (ctx.value !== store().get().chmProg) store().set(Object.assign({ chmProg: ctx.value }, reinicio()));
    },
    'chm.periodo': () => App.feedback.show('success', 'Periodo vigente: ' + PERIODO),
    'chm.tab': (ctx) => {
      if (vm(store().get()).reach(tabIdx(ctx.arg))) store().set({ chmTab: ctx.arg, chmFOpen: null });
    },
    'chm.inv': () => store().set({ chmInv: !store().get().chmInv, chmRun: null, chmResumen: false, chmAviso: false }),
    'chm.crit': (ctx) => store().set({ chmCrit: ctx.arg, chmRun: null, chmResumen: false, chmAviso: false }),
    'chm.next': () => {
      const v = vm(store().get());
      if (v.tab === 0 && v.critOk) ir(1);
      else if (v.tab === 1 && v.datosOk) ir(2);
    },
    'chm.prev': () => {
      const v = vm(store().get());
      if (v.tab > 0) store().set({ chmTab: TABS[v.tab - 1][0], chmFOpen: null });
    },

    // Datos a Procesar
    'chm.by': (ctx) => store().set({ chmBy: ctx.value }),
    'chm.searchInput': (ctx) => store().set({ chmSearch: ctx.value }),
    'chm.searchKey': (ctx) => {
      if (ctx.ev.key === 'Enter') store().set({ chmQuery: store().get().chmSearch || '' });
    },
    'chm.search': () => store().set({ chmQuery: store().get().chmSearch || '' }),
    'chm.all': () => store().set({ chmQuery: '', chmSearch: '', chmFlt: soloFiltros('a'), chmFOpen: null }),
    'chm.prod': (ctx) => {
      const sel = vm(store().get()).sel;
      store().set(Object.assign({ chmSel: sel.includes(ctx.arg) ? sel.filter((c) => c !== ctx.arg) : sel.concat(ctx.arg) }, nuevaLista()));
    },
    /** Marca o desmarca todas las filas visibles de la tabla. */
    'chm.markAll': () => {
      const v = vm(store().get());
      const cods = v.list.map((p) => p[0]);
      const todos = cods.every((c) => v.sel.includes(c));
      store().set(Object.assign({ chmSel: todos ? v.sel.filter((c) => !cods.includes(c)) : v.sel.concat(cods.filter((c) => !v.sel.includes(c))) }, nuevaLista()));
    },

    // Lista de Alumnos
    'chm.stu': (ctx) => {
      const u = Object.assign({}, store().get().chmUnsel);
      u[ctx.arg] = !u[ctx.arg];
      store().set({ chmUnsel: u, chmRun: null, chmResumen: false, chmAviso: false });
    },
    'chm.markAllStu': () => {
      const v = vm(store().get());
      const todos = v.stu.every((a) => !v.unsel[a.id]);
      const u = Object.assign({}, v.unsel);
      v.stu.forEach((a) => { u[a.id] = todos; });
      store().set({ chmUnsel: u, chmRun: null, chmResumen: false, chmAviso: false });
    },
    'chm.interfase': () => {
      const n = vm(store().get()).stuSel;
      if (n) App.feedback.show('success', 'Interfase finalizada para ' + num(n) + ' alumnos');
    },
    'chm.ask': () => {
      if (vm(store().get()).stuSel) store().set({ chmConfirm: true, chmFOpen: null });
    },
    'chm.cancelRun': () => store().set({ chmConfirm: false }),
    'chm.startRun': () => iniciar(),
    'chm.aceptar': () => store().set({ chmAviso: false, chmResumen: true }),

    // Filtros de cabecera
    'chm.fOpen': (ctx) => {
      const id = ctx.arg;
      store().set({ chmFOpen: store().get().chmFOpen === id ? null : id });
      // El store pinta en el siguiente frame: se enfoca el campo después.
      window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
        const input = document.getElementById('chm-f-' + id.replace('.', '-'));
        if (input) { input.focus(); input.select(); }
      }));
    },
    'chm.fClose': () => store().set({ chmFOpen: null }),
    'chm.fKey': (ctx) => {
      if (ctx.ev.key === 'Enter' || ctx.ev.key === 'Escape') store().set({ chmFOpen: null });
    },
    'chm.fText': (ctx) => setFlt(ctx.arg, ctx.value),
    'chm.fClear': (ctx) => { setFlt(ctx.arg, ''); store().set({ chmFOpen: null }); },
    'chm.fSel': (ctx) => {
      const [id, val] = ctx.arg.split('|');
      setFlt(id, val);
      store().set({ chmFOpen: null });
    },
  });

  App.cargaHabilMejorada = { render };
})();
