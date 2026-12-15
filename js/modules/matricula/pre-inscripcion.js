/**
 * Matrícula › Pre-Matrícula / Alumnos Nuevos (opción de menú «Pre Inscripción / Alumnos Nuevos»).
 * Plantilla maestra: Card superior de búsqueda (App.studentSearch) + Card inferior de trabajo
 * con datos académicos, condiciones comerciales y pestañas estándar.
 * En Angular: PreInscripcionComponent (+ PreInscripcionService).
 *
 * Estado (store.pi):
 *   q, open, focus, err, nf   buscador de alumno (componente compartido)
 *   cod                       alumno cargado (null = estado vacío)
 *   f                         formulario: promo, sec, cond, cuotas, emp, conv, sep, pre, pronto,
 *                             cursos { código: true }, fact { tipo, nombre, doc, dir, dist }
 *   tab                       'cur' (Cursos Preinscritos) | 'pag' (Pagante) | 'des' (Descuentos)
 *   errs                      errores de validación por campo · confirm: diálogo abierto
 *   hechos                    { código: true } alumnos con pre-matrícula registrada
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const store = () => App.ctx.store;
  const PI = () => App.data.preInscripcion;
  const money = (n) => 'S/ ' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const INITIAL = { q: '', open: false, focus: -1, err: '', nf: '', cod: null, f: null, tab: 'cur', errs: {}, confirm: false, hechos: {} };
  const vaciar = { cod: null, f: null, tab: 'cur', errs: {}, confirm: false };
  const cur = () => store().get().pi || INITIAL;
  const upd = (patch) => store().set((st) => {
    const pi = st.pi || INITIAL;
    return { pi: Object.assign({}, pi, typeof patch === 'function' ? patch(pi) : patch) };
  });
  /** Cambia campos del formulario y limpia sus errores. */
  const updF = (patch, clear) => upd((pi) => {
    const errs = Object.assign({}, pi.errs);
    (clear || Object.keys(patch)).forEach((k) => delete errs[k]);
    return { f: Object.assign({}, pi.f, patch), errs: errs };
  });

  /** Facturación por defecto: boleta a nombre del alumno, factura a nombre de la empresa. */
  function factura(tipo, a, empId) {
    const e = PI().EMPRESAS.find((x) => x.id === empId);
    if (tipo === 'Factura') return { tipo: 'Factura', nombre: e && e.id ? e.label : '', doc: e ? e.ruc : '', dir: e && e.dir ? e.dir : '', dist: e && e.dist ? e.dist : '' };
    return { tipo: 'Boleta', nombre: a.nombre, doc: a.doc.num, dir: a.direccion, dist: a.distrito };
  }

  function nuevoForm(a) {
    const cursos = {};
    PI().SERVICIOS[a.servicio].cursos.forEach((c) => { cursos[c[0]] = true; });
    return { promo: '', sec: '', cond: 'Contado', cuotas: '1', emp: '', conv: false, sep: false, pre: false, pronto: false, cursos: cursos, fact: factura('Boleta', a, '') };
  }

  /** Valores derivados (getters del componente). */
  function vm(pi) {
    const a = pi.cod ? PI().porCodigo(pi.cod) : null;
    if (!a) return { alumno: null };
    const f = pi.f;
    const serv = PI().SERVICIOS[a.servicio];
    const promos = PI().PROMOCIONES[a.servicio] || [];
    const promo = promos.find((p) => p.id === f.promo) || null;
    const sec = promo ? promo.secciones.find((x) => x[0] === f.sec) || null : null;
    const cursosSel = serv.cursos.filter((c) => f.cursos[c[0]]);
    const T = PI().TARIFA;
    // Descuentos: cada uno depende de su casilla en «Condiciones comerciales».
    const activo = { pronto: f.pronto, convenio: f.conv && !!f.emp, prepago: f.pre };
    const desc = PI().DESCUENTOS.map(([id, nombre, cond, pct]) => ({
      id, nombre, cond, pct,
      on: !!activo[id],
      bloqueado: id === 'convenio' && !f.emp,
      monto: Math.round(T.pension * pct) / 100,
    }));
    const aplicados = desc.filter((d) => d.on);
    const total = T.matricula + T.pension - aplicados.reduce((s, d) => s + d.monto, 0);
    const nCuotas = Number(f.cuotas) || 1;
    return {
      alumno: a, f, serv, promos, promo, sec, cursosSel, desc, aplicados, total, nCuotas,
      cuota: (T.pension - aplicados.reduce((s, d) => s + d.monto, 0)) / nCuotas,
      hecho: !!pi.hechos[a.codigo],
      estado: pi.hechos[a.codigo] ? 'PRE-MATRICULADO' : a.estado,
    };
  }

  /* --------------------------------------------------------------- */
  /* Card superior: búsqueda + ficha del alumno                        */
  /* --------------------------------------------------------------- */
  function fichaAlumno(v) {
    const a = v.alumno;
    const badge = '<span class="' + App.cx('chip chip--soft', v.hecho ? 'chip--ok' : 'chip--info') + '">' + esc(v.estado) + '</span>';
    return App.studentSearch.info('', [
      ['Código', a.codigo], ['Apellidos y nombres', a.nombre], ['Servicio', v.serv.label], ['Nro. de Matrícula', a.nroMatricula], ['Estado', badge, { html: true }],
    ], 'pi-strip');
  }

  /* --------------------------------------------------------------- */
  /* Card inferior · Bloque A: datos académicos y condiciones          */
  /* --------------------------------------------------------------- */
  const fieldErr = (pi, k) => (pi.errs[k] ? '<span id="pi-e-' + k + '" class="field-error" role="alert">' + esc(pi.errs[k]) + '</span>' : '');
  const req = '<span class="req" aria-hidden="true">*</span>';

  function select(pi, id, label, value, options, action, o) {
    o = o || {};
    return (
      '<div class="field pi-field"><label for="pi-' + id + '">' + label + (o.req ? ' ' + req : '') + '</label>' +
      App.PSelect.render({ id: 'pi-ps-' + id, inputId: 'pi-' + id, value: value, options: options, height: 44, onChange: action, search: !!o.search, disabled: !!o.disabled, placeholder: o.placeholder, borderColor: pi.errs[id] ? 'var(--color-error-main)' : null }) +
      fieldErr(pi, id) + '</div>'
    );
  }

  function check(on, label, action, o) {
    o = o || {};
    return (
      '<button type="button" role="checkbox" class="' + App.cx('check-toggle pi-check', o.disabled && 'is-disabled') + '" aria-checked="' + !!on + '"' +
      (o.disabled ? ' aria-disabled="true" title="' + esc(o.hint || '') + '"' : ' data-click="' + action + '"') + '>' + App.ui.ck(!!on) + esc(label) + '</button>'
    );
  }

  function bloqueA(pi, v) {
    const f = v.f;
    const O = App.PSelect.options;
    const promoOpts = O('', v.promos, 'id', 'label');
    const secOpts = v.promo ? O('', v.promo.secciones.map((x) => ({ v: x[0], l: x[0] + ' · ' + x[3] })), 'v', 'l') : [];
    const dato = (k, val) => '<div class="pi-sched__item"><dt>' + k + '</dt><dd>' + (val ? esc(val) : '<span class="pi-sched__empty">—</span>') + '</dd></div>';
    return (
      '<div class="pi-block">' +
      App.ui.cardHead('settings-sliders', 'Datos académicos y condiciones', { plain: true, sm: true, tag: 'h2', id: 'pi-datos-t' }) +
      '<p class="pi-caption">Asignación</p>' +
      '<div class="pi-row1">' +
      select(pi, 'promo', 'Promoción', f.promo, promoOpts, 'pi.promo', { req: true, search: true, placeholder: 'Selecciona una promoción' }) +
      select(pi, 'sec', 'Sección', f.sec, secOpts, 'pi.sec', { req: true, search: true, disabled: !v.promo, placeholder: v.promo ? 'Selecciona una sección' : 'Primero elige la promoción' }) +
      '<dl class="pi-sched" aria-label="Datos de la sección">' + dato('Inicio de clases', v.sec && v.sec[1]) + dato('Fin de clases', v.sec && v.sec[2]) + dato('Horario', v.sec && v.sec[3]) + '</dl>' +
      '</div>' +
      '<p class="pi-caption">Condiciones comerciales</p>' +
      '<div class="pi-row2">' +
      select(pi, 'cond', 'Condición de Pago', f.cond, O('', PI().CONDICIONES), 'pi.cond') +
      select(pi, 'cuotas', 'Nro. Cuotas', f.cuotas, O('', PI().CUOTAS[f.cond]), 'pi.f:cuotas', { disabled: f.cond === 'Contado' }) +
      select(pi, 'emp', 'Empresa', f.emp, O('', PI().EMPRESAS, 'id', 'label'), 'pi.emp', { search: true }) +
      '</div>' +
      '<div class="pi-checks" role="group" aria-label="Condiciones adicionales">' +
      check(f.conv && !!f.emp, 'Convenio', 'pi.flag:conv', { disabled: !f.emp, hint: 'Elige una empresa para aplicar el convenio' }) +
      check(f.sep, 'Separación de vacante', 'pi.flag:sep') +
      check(f.pre, 'Pre Pago', 'pi.flag:pre') +
      check(f.pronto, 'Descuento pronto pago', 'pi.flag:pronto') +
      '</div></div>'
    );
  }

  /* --------------------------------------------------------------- */
  /* Card inferior · Bloque B: pestañas                                */
  /* --------------------------------------------------------------- */
  function tabs(pi, v) {
    const tab = (id, label, extra) =>
      '<button type="button" role="tab" id="pi-tab-' + id + '" aria-controls="pi-panel" aria-selected="' + (pi.tab === id) + '"' +
      ' class="' + App.cx('tabs__tab', pi.tab === id && 'is-on') + '" data-click="pi.tab:' + id + '">' + label + (extra || '') + '</button>';
    const n = v.aplicados.length;
    return (
      '<div class="tabs" role="tablist" aria-label="Detalle de la pre-matrícula">' +
      tab('cur', 'Cursos Preinscritos', '<span class="tabs__count">(' + v.cursosSel.length + ')</span>') +
      tab('pag', 'Pagante') +
      tab('des', 'Descuentos disponibles', n ? '<span class="tabs__count">(' + n + ')</span>' : '') +
      '</div>'
    );
  }

  function cursos(pi, v) {
    const all = v.serv.cursos.length > 0 && v.cursosSel.length === v.serv.cursos.length;
    const rows = v.serv.cursos.map(([cod, nombre]) => {
      const on = !!v.f.cursos[cod];
      return (
        '<tr class="tbl__row--line" data-key="pi-c-' + cod + '">' +
        '<td class="tbl-ck">' + App.ui.ckBtn(on, { label: 'Preinscribir ' + nombre, click: 'pi.curso', attrs: ' data-cod="' + cod + '"' }) + '</td>' +
        '<td class="tbl__cell tbl__cell--strong">' + cod + '</td><td class="tbl__cell">' + esc(nombre) + '</td></tr>'
      );
    }).join('');
    return (
      '<div class="tbl-box"><table class="tbl tbl--cells pi-tbl">' +
      '<colgroup><col class="tbl-ck"><col style="width:22%"><col></colgroup>' +
      '<thead><tr class="tbl__head tbl__head--nobt"><th class="tbl-ck">' + App.ui.ckBtn(all, { label: 'Preinscribir todos los cursos', click: 'pi.cursosAll' }) + '</th><th>Código</th><th>Curso</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table></div>' +
      fieldErr(pi, 'cursos')
    );
  }

  function pagante(pi, v) {
    const T = PI().TARIFA;
    const fa = v.f.fact;
    const O = App.PSelect.options;
    const row = (concepto, monto, cls) => '<tr class="' + App.cx('tbl__row--line', cls) + '"><td class="tbl__cell">' + concepto + '</td><td class="tbl__cell tbl__cell--num pi-amount">' + monto + '</td></tr>';
    const input = (k, label, val, o) =>
      '<div class="' + App.cx('field pi-field', o && o.full && 'field--full') + '"><label for="pi-fa-' + k + '">' + label + ' ' + req + '</label>' +
      '<input id="pi-fa-' + k + '" class="' + App.cx('input pi-input', pi.errs['fa-' + k] && 'is-error') + '" value="' + esc(val) + '"' + (o && o.mode ? ' inputmode="' + o.mode + '"' : '') +
      (pi.errs['fa-' + k] ? ' aria-invalid="true" aria-describedby="pi-e-fa-' + k + '"' : '') + ' data-input="pi.fact:' + k + '">' + fieldErr(pi, 'fa-' + k) + '</div>';
    return (
      '<div class="pi-pay">' +
      '<div class="pi-pay__col"><h3 class="pi-subtitle">Tarifa generada</h3>' +
      '<div class="tbl-box"><table class="tbl tbl--cells tbl--par pi-tbl"><thead><tr class="tbl__head tbl__head--nobt"><th>Concepto</th><th class="pi-amount">Precio</th></tr></thead><tbody>' +
      row('Matrícula', money(T.matricula)) +
      row('Pensión del ciclo <span class="pi-muted">(' + v.nCuotas + (v.nCuotas === 1 ? ' cuota' : ' cuotas de ' + money(v.cuota)) + ')</span>', money(T.pension)) +
      v.aplicados.map((d) => row(esc(d.nombre) + ' <span class="pi-muted">(−' + d.pct + '%)</span>', '− ' + money(d.monto), 'pi-disc')).join('') +
      '</tbody><tfoot><tr class="pi-total"><td class="tbl__cell">Total a pagar</td><td class="tbl__cell tbl__cell--num pi-amount">' + money(v.total) + '</td></tr></tfoot></table></div></div>' +
      '<div class="pi-pay__col"><h3 class="pi-subtitle">Facturación</h3><div class="pi-fact">' +
      select(pi, 'fa-tipo', 'Tipo Doc.', fa.tipo, O('Boleta=Boleta|Factura=Factura'), 'pi.factTipo') +
      input('doc', fa.tipo === 'Factura' ? 'RUC' : (v.alumno.doc.tipo + ' / RUC'), fa.doc, { mode: 'numeric' }) +
      input('nombre', 'Persona / Razón social', fa.nombre, { full: true }) +
      input('dir', 'Dirección', fa.dir, { full: true }) +
      select(pi, 'fa-dist', 'Distrito', fa.dist, O('', PI().DISTRITOS), 'pi.factDist', { search: true }) +
      '</div></div></div>'
    );
  }

  function descuentos(v) {
    const rows = v.desc.map((d) => {
      const estado = d.on ? ['Aplicado', 'chip--ok'] : d.bloqueado ? ['Requiere empresa', 'chip--neutral'] : ['Disponible', 'chip--info'];
      const flag = { pronto: 'pronto', convenio: 'conv', prepago: 'pre' }[d.id];
      return (
        '<tr class="' + App.cx('tbl__row--line', d.bloqueado && 'is-off') + '" data-key="pi-d-' + d.id + '">' +
        '<td class="tbl-ck">' + App.ui.ckBtn(d.on, { label: 'Aplicar ' + d.nombre, click: 'pi.flag:' + flag, disabled: d.bloqueado }) + '</td>' +
        '<td class="tbl__cell tbl__cell--strong">' + esc(d.nombre) + '</td><td class="tbl__cell pi-muted">' + esc(d.cond) + '</td>' +
        '<td class="tbl__cell tbl__cell--num">' + d.pct + '%</td><td class="tbl__cell tbl__cell--num">− ' + money(d.monto) + '</td>' +
        '<td class="tbl__cell"><span class="chip chip--soft ' + estado[1] + '">' + estado[0] + '</span></td></tr>'
      );
    }).join('');
    return (
      '<div class="tbl-box"><table class="tbl tbl--cells pi-tbl pi-tbl--desc">' +
      '<colgroup><col class="tbl-ck"><col style="width:24%"><col><col style="width:9%"><col style="width:14%"><col style="width:16%"></colgroup>' +
      '<thead><tr class="tbl__head tbl__head--nobt"><th class="tbl-ck"></th><th>Descuento</th><th>Condición</th><th>Valor</th><th>Monto</th><th>Estado</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table></div>'
    );
  }

  function footer(v) {
    return (
      '<div class="card-foot">' +
      '<p class="pi-summary">' + v.cursosSel.length + (v.cursosSel.length === 1 ? ' curso' : ' cursos') + '<span class="pi-summary__dot" aria-hidden="true">•</span>Total <strong>' + money(v.total) + '</strong></p>' +
      '<div class="card-foot__actions">' +
      '<button type="button" class="btn btn--secondary" data-click="pi.cancel">Cancelar</button>' +
      '<button type="button" class="' + App.cx('btn btn--primary', v.hecho && 'is-faded') + '" data-click="pi.ask"' + (v.hecho ? ' disabled title="El alumno ya tiene una pre-matrícula registrada"' : '') + '>' +
      'Registrar Pre-Matrícula' + App.icon('arrowRight', 16) + '</button>' +
      '</div></div>'
    );
  }

  function confirmDialog(pi, v) {
    if (!pi.confirm) return '';
    const item = (k, val) => '<div class="confirm__row"><dt>' + k + '</dt><dd>' + esc(val) + '</dd></div>';
    return (
      '<div class="backdrop" data-key="pi-confirm"><div class="confirm confirm--wide" role="alertdialog" aria-modal="true" aria-labelledby="pi-cq" aria-describedby="pi-cd">' +
      '<span class="confirm__icon">' + App.icon('question', 28) + '</span>' +
      '<div class="confirm__text"><span id="pi-cq" class="confirm__title">¿Registrar la pre-matrícula?</span>' +
      '<span id="pi-cd" class="confirm__desc">Revisa el resumen antes de confirmar.</span></div>' +
      '<dl class="confirm__summary">' +
      item('Alumno', v.alumno.codigo + ' - ' + v.alumno.nombre) +
      item('Promoción', v.promo.id) +
      item('Sección', v.sec[0] + ' · ' + v.sec[3]) +
      item('Cursos', String(v.cursosSel.length)) +
      item('Condición de pago', v.f.cond + (v.nCuotas > 1 ? ' · ' + v.nCuotas + ' cuotas' : '')) +
      item('Total a pagar', money(v.total)) +
      '</dl>' +
      '<div class="confirm__actions"><button type="button" class="btn btn--secondary" data-click="pi.confirmNo">Cancelar</button>' +
      '<button type="button" class="btn btn--primary" data-click="pi.run">Confirmar</button></div></div></div>'
    );
  }

  function render(s) {
    const pi = s.pi || INITIAL;
    const v = vm(pi);
    const body = !v.alumno ? '' : pi.tab === 'pag' ? pagante(pi, v) : pi.tab === 'des' ? descuentos(v) : cursos(pi, v);
    return (
      '<div class="pi" data-key="pre-inscripcion">' +
      App.ui.crumbs(['Matrícula'], 'Pre-Matrícula / Alumnos Nuevos') +
      App.ui.pageBar('Pre-Matrícula / Alumnos Nuevos', 'Individual', [['Usuario', PI().USUARIO], ['Estado de ciclo', PI().CICLO]]) +
      '<section class="module-card pi-card" aria-labelledby="pi-search-t">' +
      App.studentSearch.render({ pfx: 'pi', q: pi.q, open: pi.open, focus: pi.focus, err: pi.err, list: PI().ALUMNOS, selected: pi.cod }) +
      (v.alumno ? fichaAlumno(v) : App.studentSearch.state({ nf: pi.nf, emptyText: 'Busca un alumno por código o nombre para iniciar su pre-matrícula.' })) +
      '</section>' +
      (v.alumno
        ? '<section class="module-card pi-card pi-card--main" aria-labelledby="pi-datos-t">' +
          bloqueA(pi, v) +
          '<div class="pi-tabs">' + tabs(pi, v) +
          '<div id="pi-panel" role="tabpanel" aria-labelledby="pi-tab-' + pi.tab + '" class="pi-panel">' + body + '</div></div>' +
          footer(v) +
          '</section>' +
          confirmDialog(pi, v)
        : '') +
      '</div>'
    );
  }

  /* --------------------------------------------------------------- */
  /* Acciones                                                          */
  /* --------------------------------------------------------------- */
  function cargar(a) {
    upd({ q: a.label, open: false, focus: -1, err: '', nf: '', cod: a.codigo, f: nuevoForm(a), tab: 'cur', errs: {}, confirm: false });
  }

  App.studentSearch.register('pi', { cur: cur, upd: upd, alumnos: () => PI().ALUMNOS, load: cargar, reset: () => vaciar });

  /** Valida antes de abrir la confirmación; devuelve los errores y la pestaña a mostrar. */
  function validar(v) {
    const e = {};
    let tab = null;
    if (!v.f.promo) e.promo = 'Selecciona la promoción.';
    if (!v.sec) e.sec = 'Selecciona la sección.';
    if (!v.cursosSel.length) { e.cursos = 'Marca al menos un curso.'; tab = 'cur'; }
    const fa = v.f.fact;
    const doc = (fa.doc || '').trim();
    if (fa.tipo === 'Factura' && !/^\d{11}$/.test(doc)) e['fa-doc'] = 'El RUC debe tener 11 dígitos.';
    if (fa.tipo === 'Boleta' && !/^(\d{8}|\d{9}|\d{11})$/.test(doc)) e['fa-doc'] = 'Ingresa un DNI (8), CE (9) o RUC (11) válido.';
    if (!(fa.nombre || '').trim()) e['fa-nombre'] = 'Ingresa la persona o razón social.';
    if (!(fa.dir || '').trim()) e['fa-dir'] = 'Ingresa la dirección.';
    if (!fa.dist) e['fa-dist'] = 'Selecciona el distrito.';
    if (!tab && (e['fa-doc'] || e['fa-nombre'] || e['fa-dir'] || e['fa-dist'])) tab = 'pag';
    return { e, tab };
  }

  App.actions.register({
    'pi.tab': (ctx) => upd({ tab: ctx.arg }),
    'pi.promo': (ctx) => updF({ promo: ctx.value, sec: '' }, ['promo', 'sec']),
    'pi.sec': (ctx) => updF({ sec: ctx.value }),
    'pi.f': (ctx) => updF({ [ctx.arg]: ctx.value }),
    'pi.cond': (ctx) => updF({ cond: ctx.value, cuotas: PI().CUOTAS[ctx.value][0] }, ['cond', 'cuotas']),
    'pi.emp': (ctx) => upd((pi) => {
      const a = PI().porCodigo(pi.cod);
      const f = Object.assign({}, pi.f, { emp: ctx.value, conv: ctx.value ? pi.f.conv : false });
      // Con factura, los datos de facturación siguen a la empresa elegida.
      if (f.fact.tipo === 'Factura') f.fact = factura('Factura', a, ctx.value);
      return { f: f };
    }),
    'pi.flag': (ctx) => upd((pi) => {
      if (ctx.arg === 'conv' && !pi.f.emp) return {};
      return { f: Object.assign({}, pi.f, { [ctx.arg]: !pi.f[ctx.arg] }) };
    }),
    'pi.curso': (ctx) => upd((pi) => {
      const c = Object.assign({}, pi.f.cursos, { [ctx.data.cod]: !pi.f.cursos[ctx.data.cod] });
      const errs = Object.assign({}, pi.errs);
      delete errs.cursos;
      return { f: Object.assign({}, pi.f, { cursos: c }), errs: errs };
    }),
    'pi.cursosAll': () => upd((pi) => {
      const lista = PI().SERVICIOS[PI().porCodigo(pi.cod).servicio].cursos;
      const all = lista.every((c) => pi.f.cursos[c[0]]);
      const c = {};
      lista.forEach((x) => { c[x[0]] = !all; });
      const errs = Object.assign({}, pi.errs);
      delete errs.cursos;
      return { f: Object.assign({}, pi.f, { cursos: c }), errs: errs };
    }),
    'pi.factTipo': (ctx) => upd((pi) => {
      const a = PI().porCodigo(pi.cod);
      const errs = Object.assign({}, pi.errs);
      ['fa-doc', 'fa-nombre', 'fa-dir', 'fa-dist'].forEach((k) => delete errs[k]);
      return { f: Object.assign({}, pi.f, { fact: factura(ctx.value, a, pi.f.emp) }), errs: errs };
    }),
    'pi.factDist': (ctx) => upd((pi) => {
      const errs = Object.assign({}, pi.errs);
      delete errs['fa-dist'];
      return { f: Object.assign({}, pi.f, { fact: Object.assign({}, pi.f.fact, { dist: ctx.value }) }), errs: errs };
    }),
    'pi.fact': (ctx) => upd((pi) => {
      const errs = Object.assign({}, pi.errs);
      delete errs['fa-' + ctx.arg];
      return { f: Object.assign({}, pi.f, { fact: Object.assign({}, pi.f.fact, { [ctx.arg]: ctx.value }) }), errs: errs };
    }),
    'pi.cancel': () => upd(Object.assign({ q: '', open: false, focus: -1, err: '', nf: '' }, vaciar)),
    'pi.ask': () => {
      const pi = cur();
      const v = vm(pi);
      if (!v.alumno || v.hecho) return;
      const r = validar(v);
      if (Object.keys(r.e).length) {
        upd(Object.assign({ errs: r.e }, r.tab ? { tab: r.tab } : {}));
        return App.feedback.show('error', 'Faltan datos para registrar', 'Revisa los campos marcados en rojo.');
      }
      upd({ confirm: true });
    },
    'pi.confirmNo': () => upd({ confirm: false }),
    'pi.run': () => {
      const pi = cur();
      const v = vm(pi);
      if (!v.alumno) return upd({ confirm: false });
      upd({ confirm: false, hechos: Object.assign({}, pi.hechos, { [v.alumno.codigo]: true }) });
      App.feedback.show('success', 'Pre-matrícula registrada', 'La pre-matrícula ha sido registrada satisfactoriamente.');
    },
  });

  App.preInscripcion = { render };
})();
