/**
 * Matrícula › Generación Carga Hábil Extensión · Vista mejorada.
 * Mantiene los campos del sistema actual (alumno, última matrícula, sede destino, producto,
 * pre pago y cursos) con la interfaz renovada. Solo se muestra con el modo «Vista mejorada».
 * En Angular: CargaHabilExtMejoradaComponent.
 *
 * Flujo: 1. El botón de búsqueda abre el buscador → al elegir un alumno se completan sus datos.
 *        2. Sede Destino + botón junto a Producto → modal Periodo / Producto → se habilita Procesar.
 *        3. Procesar (con Pre Pago opcional) → Promoción y Cursos se completan → aviso «Se generó…».
 *        Nuevo limpia todo.
 *
 * Estado: cheAlu (código), cheSede, cheProd (opción de periodo/producto), chePre, cheHecho (procesado),
 *         cheBus / cheQ (buscador de alumnos), chePer (modal periodo/producto), cheAviso,
 *         cheFlt { cod, cur }, cheFOpen.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const store = () => App.ctx.store;
  const norm = (t) => App.format.norm(String(t || '').trim());

  const SEDES = ['LIMA - PUEBLO LIBRE', 'LIMA - CENTRO', 'LIMA - NORTE', 'LIMA - SUR', 'CALLAO', 'AREQUIPA'];
  const SEDE_INICIAL = 'LIMA - PUEBLO LIBRE';

  /** Alumnos de demostración con su última matrícula. */
  const ALUMNOS = [
    { cod: 'PL75346435', nom: 'TARAZONA VEAS LISSET ESTHER', prod: 'ADMINISTRACION DE NEGOCIOS', per: '2019-I', sede: 'LIMA - PUEBLO LIBRE', prom: 'ADN-2018-II-M', sec: 'I.06.2018-II', est: 'MATRICULADO' },
    { cod: 'PL48238253', nom: 'MARTINEZ VASQUEZ LIZETH ANGELA', prod: 'ADMINISTRACION DE NEGOCIOS', per: '2019-I', sede: 'LIMA - CENTRO', prom: 'ADN-2018-II-N', sec: 'I.06.2018-II', est: 'MATRICULADO' },
    { cod: 'PL76211937', nom: 'NUÑEZ MEDINA OSCAR MIGUEL', prod: 'MARKETING', per: '2018-II', sede: 'LIMA - NORTE', prom: 'MKT-2018-II-M', sec: 'II.02.2018-II', est: 'RETIRADO' },
    { cod: 'PL43738745', nom: 'MALQUI FLORES ROSANGELA', prod: 'DE CONTABILIDAD', per: '2019-I', sede: 'LIMA - PUEBLO LIBRE', prom: 'CON-2018-II-T', sec: 'VI.03.2018-II', est: 'MATRICULADO' },
    { cod: 'PL46609715', nom: 'CAMPOS SARAVIA ANDRES DE LOS SANTOS', prod: 'ADMINISTRACIÓN LOGÍSTICA', per: '2019-I', sede: 'CALLAO', prom: 'LOG-2018-II-N', sec: 'VI.01.2018-II', est: 'MATRICULADO' },
    { cod: 'PL74589016', nom: 'SAYAN REY FLAVIO RENATO', prod: 'DESARROLLO DE SOFTWARE E INTELIGENCIA DE NEGOCIOS', per: '2018-II', sede: 'LIMA - SUR', prom: 'DSI-2018-II-M', sec: 'I.05.2018-II', est: 'RESERVA' },
    { cod: 'PL73223720', nom: 'MONTES PRINCIPE JAIR LORENZO', prod: 'GESTIÓN DE RECURSOS HUMANOS', per: '2019-I', sede: 'AREQUIPA', prom: 'GRH-2018-II-M', sec: 'I.08.2018-II', est: 'MATRICULADO' },
    { cod: 'PL72776238', nom: 'PACAHUALA MOLLO LUCIA ALEJANDRA', prod: 'ADMINISTRACIÓN TURÍSTICA', per: '2019-I', sede: 'LIMA - PUEBLO LIBRE', prom: 'TUR-2018-II-T', sec: 'I.08.2018-II', est: 'MATRICULADO' },
  ];

  /** Cursos del producto 0600 (DE ADMINISTRACIÓN DE EMPRESAS). */
  const CURSOS_0600 = [
    ['00045', 'MATEMÁTICA FINANCIERA'],
    ['00061', 'ESTADÍSTICA PARA LOS NEGOCIOS'],
    ['00239', 'INVESTIGACIÓN DE MERCADOS'],
    ['01366', 'ENGLISH AS A SECOND LANGUAGE II'],
    ['01367', 'COMUNICACIONES PARA LOS NEGOCIOS II'],
    ['01450', 'CONTABILIDAD PARA LA GESTIÓN'],
    ['01451', 'LABORATORIO DE INTEGRACIÓN I: PROCESOS ADMINISTRATIVOS'],
  ];
  /** Opciones de Periodo / Producto: { id, periodo, promocion, nombre, cursos }. */
  const PRODUCTOS = [
    { id: 'PL.0600.I.2019-I', periodo: '2019-I', promocion: 'PL.0600.I.2019-I', nombre: 'DE ADMINISTRACIÓN DE EMPRESAS', cursos: CURSOS_0600 },
    { id: 'PL.0600.II.2019-II', periodo: '2019-II', promocion: 'PL.0600.II.2019-II', nombre: 'DE ADMINISTRACIÓN DE EMPRESAS', cursos: CURSOS_0600 },
  ];
  const etiqueta = (p) => '(' + p.promocion + ') ' + p.nombre;

  const alumno = (cod) => ALUMNOS.find((a) => a.cod === cod) || null;
  const producto = (id) => PRODUCTOS.find((p) => p.id === id) || null;

  function vm(s) {
    const alu = alumno(s.cheAlu);
    const prod = alu ? producto(s.cheProd) : null;
    const flt = s.cheFlt || {};
    const qc = norm(flt.cod);
    const qn = norm(flt.cur);
    // Los cursos y la promoción aparecen al procesar.
    const hecho = !!(prod && s.cheHecho);
    const cursos = hecho ? prod.cursos.filter((c) => (!qc || norm(c[0]).includes(qc)) && (!qn || norm(c[1]).includes(qn))) : [];
    return { alu, prod, hecho, cursos, flt, sede: s.cheSede || SEDE_INICIAL, pre: !!s.chePre };
  }

  /* ------------------------- Vistas ------------------------- */
  const campo = (id, label, valor, cls) =>
    '<div class="' + App.cx('field', cls) + '"><label for="' + id + '">' + esc(label) + '</label>' +
    '<input id="' + id + '" class="input che-ro" type="text" value="' + esc(valor || '') + '" disabled></div>';

  function tarjetaAlumno(v) {
    return (
      '<section class="module-card che-card" aria-label="Búsqueda de alumno"><div class="che-alu">' +
      '<div class="field che-alu__cod"><label for="che-cod">Código</label><div class="che-cod">' +
      '<input id="che-cod" class="input che-ro" type="text" value="' + esc(v.alu ? v.alu.cod : '') + '" disabled>' +
      '<button type="button" class="btn btn--medium btn--secondary che-sq" aria-label="Buscar alumno" title="Buscar alumno" data-click="che.abrir">' + App.icon('search', 18) + '</button>' +
      '</div></div>' +
      campo('che-nom', 'Apellidos y nombres', v.alu && v.alu.nom, 'che-alu__nom') +
      '</div></section>'
    );
  }

  function tarjetaMatricula(v) {
    const a = v.alu || {};
    return (
      '<section class="module-card che-card" aria-labelledby="che-ult-t">' +
      '<div class="che-head"><span id="che-ult-t" class="che-title">Información Última Matrícula</span></div>' +
      '<div class="che-grid">' +
      campo('che-u-prod', 'Producto', a.prod) + campo('che-u-per', 'Periodo', a.per) + campo('che-u-sede', 'Sede', a.sede) +
      campo('che-u-prom', 'Promoción', a.prom) + campo('che-u-sec', 'Sección', a.sec) + campo('che-u-est', 'Estado matrícula', a.est) +
      '</div></section>'
    );
  }

  function th(s, col, label, cls) {
    const val = (s.cheFlt || {})[col] || '';
    const abierto = s.cheFOpen === col;
    const pop = abierto
      ? '<div class="chm-fpop" role="dialog" aria-label="Filtrar ' + esc(label) + '">' +
        '<input id="che-f-' + col + '" class="input chm-fpop__input" type="text" autocomplete="off" placeholder="Contiene…" value="' + esc(val) + '"' +
        ' data-input="che.fText:' + col + '" data-keydown="che.fKey">' +
        '<div class="chm-fpop__foot">' + (val ? '<button type="button" class="link-btn" data-click="che.fClear:' + col + '">Limpiar</button>' : '<span></span>') +
        '<button type="button" class="btn btn--primary btn--small" data-click="che.fClose">Aplicar</button></div></div>'
      : '';
    return (
      '<th class="' + App.cx('chm-th', cls) + '"><span class="chm-th__in">' + esc(label) +
      '<button type="button" class="' + App.cx('chm-fbtn', val.trim() && 'is-active', abierto && 'is-open') + '" aria-label="Filtrar ' + esc(label) + '" aria-expanded="' + abierto + '"' +
      ' title="Filtrar" data-click="che.fOpen:' + col + '">' + App.icon('filter', 12) + '</button></span>' + pop + '</th>'
    );
  }

  function tarjetaDestino(s, v) {
    const listo = !!(v.alu && v.prod);
    const vacio = !v.alu
      ? 'Busca y selecciona un alumno para visualizar sus cursos disponibles'
      : !v.prod ? 'Selecciona el periodo / producto para continuar'
      : !v.hecho ? 'Presiona Procesar para generar los cursos'
      : 'No hay cursos con estos filtros';
    return (
      '<section class="module-card che-card che-card--main" aria-label="Configuración de destino y cursos">' +
      '<div class="che-dest">' +
      '<label class="field">Sede Destino' +
      App.PSelect.render({ id: 'che-sede', value: v.sede, options: SEDES.map((x) => ({ value: x, label: x })), height: 44, onChange: 'che.sede' }) +
      '</label>' +
      '<div class="field"><label for="che-prod">Producto</label><div class="che-cod">' +
      '<input id="che-prod" class="input che-ro" type="text" value="' + esc(v.prod ? etiqueta(v.prod) : '') + '" disabled' +
      ' placeholder="' + (v.alu ? 'Seleccione periodo / producto' : 'Seleccione un alumno primero') + '" title="' + esc(v.prod ? etiqueta(v.prod) : '') + '">' +
      '<button type="button" class="btn btn--medium btn--secondary che-sq" aria-label="Seleccionar periodo / producto" title="Seleccionar periodo / producto"' +
      (v.alu ? ' data-click="che.abrirPer"' : ' disabled') + '>' + App.icon('calendar', 18) + '</button>' +
      '</div></div>' +
      '<div class="che-act">' +
      '<button type="button" class="btn btn--medium btn--primary" ' + (listo ? 'data-click="che.procesar"' : 'disabled aria-disabled="true" title="Seleccione un alumno y el periodo / producto"') + '>' +
      App.icon('check', 16, { stroke: 'var(--color-white)' }) + 'Procesar</button>' +
      '<span class="che-prom">Promoción: <strong>' + (v.hecho ? esc('(' + v.prod.promocion + ')') : '—') + '</strong></span></div>' +
      '<div class="che-pre"><button type="button" role="checkbox" class="check-toggle che-pre__ck" aria-checked="' + v.pre + '"' +
      (v.alu ? ' data-click="che.pre"' : ' disabled') + '>' + App.ui.ck(v.pre) + 'Pre Pago</button></div>' +
      '</div>' +
      '<div class="che-head che-head--cursos"><span class="che-title">Cursos:</span>' +
      (v.hecho ? '<span class="chm-count">' + v.cursos.length + (v.cursos.length === 1 ? ' curso' : ' cursos') + '</span>' : '') + '</div>' +
      (s.cheFOpen ? '<div class="chm-scrim" data-click="che.fClose"></div>' : '') +
      '<div class="chm-tblwrap"><div class="tbl-scroll"><table class="tbl tbl--compact chm-tbl che-tbl"><thead><tr class="tbl__head">' +
      th(s, 'cod', 'CÓDIGO', 'che-th-cod') + th(s, 'cur', 'CURSO') +
      '</tr></thead><tbody>' +
      v.cursos.map((c) =>
        '<tr class="tbl__row tbl__row--hover" data-key="che-c-' + c[0] + '"><td class="tbl__cell tbl__cell--strong che-td-cod">' + c[0] + '</td>' +
        '<td class="tbl__cell" title="' + esc(c[1]) + '">' + esc(c[1]) + '</td></tr>'
      ).join('') +
      '</tbody></table></div>' +
      (v.cursos.length ? '' : '<div class="che-empty">' + App.icon('book', 22) + '<span>' + esc(vacio) + '</span></div>') +
      '</div>' +
      '<div class="chm-foot che-foot">' +
      '<button type="button" class="btn btn--medium btn--secondary" data-click="che.nuevo">' + App.icon('conval', 16) + 'Nuevo</button>' +
      '</div></section>'
    );
  }

  /** Selección de Periodo / Producto (modal). */
  function selectorPeriodo(s, v) {
    if (!s.chePer) return '';
    return (
      '<div class="backdrop" data-key="che-per" data-keydown="che.perKey"><div class="modal modal--plain che-bus che-per" role="dialog" aria-modal="true" aria-labelledby="che-per-t">' +
      '<div class="modal__head"><div class="che-bus__titles"><span id="che-per-t" class="modal__title">Seleccionar periodo / producto</span>' +
      '<span class="modal__sub">Sede destino: <strong>' + esc(v.sede) + '</strong></span></div>' +
      '<button type="button" class="close-btn close-btn--small" title="Cerrar" aria-label="Cerrar" data-click="che.cerrarPer">' + App.icon('close', 18) + '</button></div>' +
      '<div class="che-bus__body"><div class="tbl-scroll"><table class="tbl tbl--compact che-bus__tbl"><thead><tr class="tbl__head"><th class="che-th-cod">PERIODO</th><th>PRODUCTO</th></tr></thead><tbody>' +
      PRODUCTOS.map((p) => {
        const on = v.prod && v.prod.id === p.id;
        return (
          '<tr class="' + App.cx('tbl__row tbl__row--hover tbl__row--click', on && 'is-on') + '" tabindex="0" id="' + (on ? 'che-p-sel' : p === PRODUCTOS[0] ? 'che-per-first' : 'che-p-' + p.id.replace(/\W/g, '')) + '" data-key="che-p-' + p.id + '" data-click="che.elegirPer:' + p.id + '" data-keydown="che.elegirPerKey" data-id="' + p.id + '">' +
          '<td class="tbl__cell tbl__cell--strong che-td-cod">' + esc(p.periodo) + '</td>' +
          '<td class="tbl__cell" title="' + esc(etiqueta(p)) + '">' + esc(etiqueta(p)) + '</td></tr>'
        );
      }).join('') +
      '</tbody></table></div></div></div></div>'
    );
  }

  /** Aviso al procesar. */
  function aviso(s) {
    if (!s.cheAviso) return '';
    return (
      '<div class="backdrop" data-key="che-aviso" data-keydown="che.avisoKey"><div class="confirm confirm--marca chm-dlg" role="alertdialog" aria-modal="true" aria-labelledby="che-aviso-t">' +
      '<span class="confirm__icon">' + App.icon('info', 28) + '</span>' +
      '<span id="che-aviso-t" class="confirm__title chm-dlg__msg">Se generó correctamente la matrícula.</span>' +
      '<div class="confirm__actions chm-dlg__actions"><button type="button" id="che-aviso-ok" class="btn btn--medium btn--primary" data-click="che.aceptar">Aceptar</button></div>' +
      '</div></div>'
    );
  }

  /** Buscador de alumnos (modal). */
  function buscador(s) {
    if (!s.cheBus) return '';
    const q = norm(s.cheQ);
    const lista = q ? ALUMNOS.filter((a) => norm(a.cod + ' ' + a.nom).includes(q)) : ALUMNOS;
    return (
      '<div class="backdrop" data-key="che-bus" data-keydown="che.busKey"><div class="modal modal--plain che-bus" role="dialog" aria-modal="true" aria-labelledby="che-bus-t">' +
      '<div class="modal__head"><div class="che-bus__titles"><span id="che-bus-t" class="modal__title">Buscar alumno</span>' +
      '<span class="modal__sub">Busca por código o por apellidos y nombres.</span></div>' +
      '<button type="button" class="close-btn close-btn--small" title="Cerrar" aria-label="Cerrar" data-click="che.cerrarBus">' + App.icon('close', 18) + '</button></div>' +
      '<div class="che-bus__search"><div class="search"><span class="search__icon">' + App.icon('search', 17, { stroke: 'var(--color-gray-500)' }) + '</span>' +
      '<input id="che-bus-q" class="search__input" type="text" autocomplete="off" value="' + esc(s.cheQ || '') + '" placeholder="Ej. PL75346435 o TARAZONA" aria-label="Buscar alumno" data-input="che.q"></div></div>' +
      '<div class="che-bus__body"><div class="tbl-scroll"><table class="tbl tbl--compact che-bus__tbl"><thead><tr class="tbl__head"><th class="che-th-cod">CÓDIGO</th><th>APELLIDOS Y NOMBRES</th><th class="che-th-prod">ÚLTIMO PRODUCTO</th></tr></thead><tbody>' +
      lista.map((a) =>
        '<tr class="tbl__row tbl__row--hover tbl__row--click" tabindex="0" data-key="che-b-' + a.cod + '" data-click="che.elegir:' + a.cod + '" data-keydown="che.elegirKey" data-cod="' + a.cod + '">' +
        '<td class="tbl__cell tbl__cell--strong che-td-cod">' + a.cod + '</td><td class="tbl__cell" title="' + esc(a.nom) + '">' + esc(a.nom) + '</td>' +
        '<td class="tbl__cell tbl__cell--muted che-td-prod" title="' + esc(a.prod) + '">' + esc(a.prod) + '</td></tr>'
      ).join('') +
      '</tbody></table></div>' +
      (lista.length ? '' : '<div class="empty-state empty-state--sm">No se encontraron alumnos.</div>') +
      '</div></div></div>'
    );
  }

  function render(s) {
    const v = vm(s);
    return (
      '<div data-key="carga-habil-ext-mejorada">' +
      App.ui.crumbs(['Inicio', 'Matrícula'], 'Generación Carga Hábil Extensión') +
      App.ui.pageHead('Generación Carga Hábil Extensión', 'Genera la carga hábil de un alumno en un producto de extensión y la sede de destino.') +
      tarjetaAlumno(v) + tarjetaMatricula(v) + tarjetaDestino(s, v) + buscador(s) + selectorPeriodo(s, v) + aviso(s) +
      '</div>'
    );
  }

  /* ------------------------- Acciones ------------------------- */
  const LIMPIO = { cheAlu: null, cheSede: SEDE_INICIAL, cheProd: null, chePre: false, cheHecho: false, cheBus: false, cheQ: '', chePer: false, cheAviso: false, cheFlt: {}, cheFOpen: null };
  const enfocar = (id) => window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
    const el = document.getElementById(id);
    if (el) { el.focus({ preventScroll: true }); if (el.select) el.select(); }
  }));
  const elegir = (cod) => {
    if (!alumno(cod)) return;
    store().set({ cheAlu: cod, cheProd: null, chePre: false, cheHecho: false, cheFlt: {}, cheBus: false, cheQ: '' });
    App.feedback.show('success', 'Alumno seleccionado');
  };

  /** Elegir periodo / producto: se rellena Producto y se habilita Procesar (lo procesado se reinicia). */
  const elegirPer = (id) => {
    if (!producto(id)) return;
    store().set({ cheProd: id, cheHecho: false, cheFlt: {}, chePer: false });
  };

  App.actions.register({
    'che.abrir': () => { store().set({ cheBus: true, cheQ: '' }); enfocar('che-bus-q'); },
    'che.cerrarBus': () => store().set({ cheBus: false }),
    'che.busKey': (ctx) => { if (ctx.ev.key === 'Escape') store().set({ cheBus: false }); },
    'che.q': (ctx) => store().set({ cheQ: ctx.value }),
    'che.elegir': (ctx) => elegir(ctx.arg),
    'che.elegirKey': (ctx) => {
      if (ctx.ev.key === 'Enter' || ctx.ev.key === ' ') { ctx.ev.preventDefault(); elegir(ctx.data.cod); }
    },
    'che.sede': (ctx) => store().set({ cheSede: ctx.value }),
    'che.abrirPer': () => {
      if (!store().get().cheAlu) return;
      store().set({ chePer: true });
      enfocar(store().get().cheProd ? 'che-p-sel' : 'che-per-first');
    },
    'che.cerrarPer': () => store().set({ chePer: false }),
    'che.perKey': (ctx) => { if (ctx.ev.key === 'Escape') store().set({ chePer: false }); },
    'che.elegirPer': (ctx) => elegirPer(ctx.arg),
    'che.elegirPerKey': (ctx) => {
      if (ctx.ev.key === 'Enter' || ctx.ev.key === ' ') { ctx.ev.preventDefault(); elegirPer(ctx.data.id); }
    },
    'che.pre': () => store().set({ chePre: !store().get().chePre }),
    'che.procesar': () => {
      const v = vm(store().get());
      if (!v.alu || !v.prod) return;
      store().set({ cheHecho: true, cheAviso: true, cheFlt: {}, cheFOpen: null });
      enfocar('che-aviso-ok');
    },
    'che.aceptar': () => store().set({ cheAviso: false }),
    'che.avisoKey': (ctx) => { if (ctx.ev.key === 'Escape' || ctx.ev.key === 'Enter') { ctx.ev.preventDefault(); store().set({ cheAviso: false }); } },
    'che.nuevo': () => { store().set(Object.assign({}, LIMPIO)); },
    // Filtros de cabecera de la tabla de cursos
    'che.fOpen': (ctx) => {
      const abierto = store().get().cheFOpen === ctx.arg;
      store().set({ cheFOpen: abierto ? null : ctx.arg });
      if (!abierto) enfocar('che-f-' + ctx.arg);
    },
    'che.fClose': () => store().set({ cheFOpen: null }),
    'che.fKey': (ctx) => { if (ctx.ev.key === 'Enter' || ctx.ev.key === 'Escape') store().set({ cheFOpen: null }); },
    'che.fText': (ctx) => store().set({ cheFlt: Object.assign({}, store().get().cheFlt, { [ctx.arg]: ctx.value }) }),
    'che.fClear': (ctx) => store().set({ cheFlt: Object.assign({}, store().get().cheFlt, { [ctx.arg]: '' }), cheFOpen: null }),
  });

  App.cargaHabilExtMejorada = { render };
})();
