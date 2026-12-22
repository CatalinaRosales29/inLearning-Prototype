/**
 * Matrícula › Pre Inscripción / Alumnos Nuevos · Vista mejorada («Pre-matrícula / Alumnos nuevos»).
 * Mantiene los campos del sistema actual (interesado, promoción, sección, fechas, horario, cursos,
 * pagante y descuentos) con la interfaz renovada. Solo se muestra con el modo «Vista mejorada»;
 * la Propuesta UX sigue en pre-inscripcion.js.
 * En Angular: PreInscripcionMejoradaComponent.
 *
 * Flujo: «…» Interesado → «…» Promoción (Búsqueda de promociones) → «…» Sección (rellena fechas y horario)
 *        → pestañas Cursos Preinscritos / Pagante · «…» Descuento abre «Descuentos disponibles» → Grabar → confirmación con
 *        resumen → «Sí» graba, muestra el aviso y rellena el No. de Matrícula. Nuevo limpia todo.
 *
 * Estado: pinInt, pinProm, pinSec, pinModal ('int' | 'prom' | 'sec' | 'desc'), pinQ, pinDescTmp (selección en el modal), pinPF { sede, div, prog, per, ciclo, q },
 *         pinTab, pinOff { [curso]: true }, pinDesc { [id]: true }, pinConfirm, pinAviso, pinNro, pinSeq,
 *         pinServ, pinConv, pinEmp, pinDescOn, pinCond, pinCuotas, pinSep, pinPre.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const store = () => App.ctx.store;
  const norm = (t) => App.format.norm(String(t || '').trim());
  const soles = (n) => 'S/ ' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  /* ------------------------- Datos de demostración ------------------------- */
  /** Interesados (postulantes registrados previamente). */
  const INTERESADOS = [
    { cod: '1028192', nom: 'PINEDA CASTAÑEDA LIAM', dni: '72845196', dir: 'Av. Brasil 2280, Dpto. 401', dist: 'PUEBLO LIBRE', tel: '987 654 321', counter: 'ACOSTA RIVERA JUAN CARLOS' },
    { cod: '1028205', nom: 'ROJAS MENDOZA ARIANA SOFÍA', dni: '74512983', dir: 'Jr. Huáscar 1150', dist: 'JESÚS MARÍA', tel: '956 321 478', counter: 'MEDINA SALAS ROSA' },
    { cod: '1028217', nom: 'QUISPE HUAMÁN DIEGO ALONSO', dni: '71236548', dir: 'Av. La Marina 3015', dist: 'SAN MIGUEL', tel: '945 789 123', counter: 'ACOSTA RIVERA JUAN CARLOS' },
    { cod: '1028233', nom: 'TORRES VILLANUEVA MARÍA FERNANDA', dni: '70985214', dir: 'Calle Los Olivos 245', dist: 'MAGDALENA DEL MAR', tel: '912 456 789', counter: 'VEGA LOZANO PATRICIA' },
    { cod: '1028248', nom: 'SALAZAR PAREDES BRUNO ANDRÉ', dni: '73654128', dir: 'Av. Sucre 880', dist: 'PUEBLO LIBRE', tel: '934 852 167', counter: 'MEDINA SALAS ROSA' },
    { cod: '1028260', nom: 'CHÁVEZ LEÓN XIMENA VALERIA', dni: '75896321', dir: 'Jr. Ica 455', dist: 'CERCADO DE LIMA', tel: '998 741 236', counter: 'VEGA LOZANO PATRICIA' },
  ];

  const SEDES = ['LIMA - PUEBLO LIBRE', 'LIMA - CENTRO', 'LIMA - NORTE'];
  const DIVISIONES = ['CARRERA PROFESIONAL', 'FORMACIÓN CONTINUA'];
  const PROGRAMAS = ['CARRERAS PROFESIONALES', 'DIPLOMADOS'];
  const PERIODOS = ['2019-I', '2019-II'];
  const CICLOS = ['I', 'II', 'III'];

  const CUR = {
    '0002': [['00012', 'FUNDAMENTOS DE ADMINISTRACIÓN', 4], ['00045', 'MATEMÁTICA FINANCIERA', 3], ['00103', 'CONTABILIDAD GENERAL', 4], ['01365', 'ENGLISH AS A SECOND LANGUAGE I', 2], ['01368', 'COMUNICACIONES PARA LOS NEGOCIOS I', 3], ['00150', 'ECONOMÍA EMPRESARIAL', 3]],
    '0478': [['00012', 'FUNDAMENTOS DE ADMINISTRACIÓN', 4], ['00220', 'SISTEMA FINANCIERO PERUANO', 3], ['00103', 'CONTABILIDAD GENERAL', 4], ['01365', 'ENGLISH AS A SECOND LANGUAGE I', 2], ['00045', 'MATEMÁTICA FINANCIERA', 3]],
    '0479': [['00310', 'INTRODUCCIÓN A LA GESTIÓN DEL TALENTO', 4], ['00311', 'PSICOLOGÍA ORGANIZACIONAL', 3], ['00103', 'CONTABILIDAD GENERAL', 4], ['01365', 'ENGLISH AS A SECOND LANGUAGE I', 2], ['01368', 'COMUNICACIONES PARA LOS NEGOCIOS I', 3]],
    '0008': [['00401', 'FUNDAMENTOS DE MARKETING', 4], ['00402', 'COMPORTAMIENTO DEL CONSUMIDOR', 3], ['00045', 'MATEMÁTICA FINANCIERA', 3], ['01365', 'ENGLISH AS A SECOND LANGUAGE I', 2], ['01368', 'COMUNICACIONES PARA LOS NEGOCIOS I', 3]],
  };
  /** Secciones estándar de una promoción del ciclo I 2019-I: [código, aula, horario, inicio, fin, vacantes]. */
  const SECS = (per) => per === '2019-II'
    ? [['I.01.2019-II', 'AULA-PL54', 'Lun a Vie 07:00 - 10:15', '19/08/2019', '28/10/2019', 22], ['I.02.2019-II', 'AULA-PL55', 'Lun a Vie 19:00 - 22:15', '19/08/2019', '28/10/2019', 30]]
    : [['I.01.2019-I', 'AULA-PL54', 'Lun a Vie 07:00 - 10:15', '08/04/2019', '17/06/2019', 18], ['I.02.2019-I', 'AULA-PL55', 'Lun a Vie 10:20 - 13:35', '08/04/2019', '17/06/2019', 25], ['I.03.2019-I', 'AULA-PL60', 'Lun a Vie 19:00 - 22:15', '08/04/2019', '17/06/2019', 9]];
  const P = (cod, nombre, sede, per, prog, div) => ({
    id: 'PL.' + cod + '.I.' + per, cod: cod, nombre: nombre, sede: sede, per: per, ciclo: 'I',
    div: div || 'CARRERA PROFESIONAL', prog: prog || 'CARRERAS PROFESIONALES', cursos: CUR[cod], secciones: SECS(per),
  });
  const PROMOCIONES = [
    P('0002', 'ADMINISTRACIÓN DE NEGOCIOS', 'LIMA - PUEBLO LIBRE', '2019-I'),
    P('0478', 'ADMINISTRACIÓN DE NEGOCIOS BANCARIOS Y FINANCIEROS', 'LIMA - PUEBLO LIBRE', '2019-I'),
    P('0479', 'GESTIÓN DE RECURSOS HUMANOS', 'LIMA - PUEBLO LIBRE', '2019-I'),
    P('0008', 'MARKETING', 'LIMA - PUEBLO LIBRE', '2019-I'),
    P('0002', 'ADMINISTRACIÓN DE NEGOCIOS', 'LIMA - PUEBLO LIBRE', '2019-II'),
    P('0002', 'ADMINISTRACIÓN DE NEGOCIOS', 'LIMA - CENTRO', '2019-I'),
    P('0008', 'MARKETING', 'LIMA - NORTE', '2019-I'),
  ].map((p, i) => Object.assign(p, { key: p.id + '|' + p.sede, n: i }));

  /** Tarifa a pagar al pre-matricularse. */
  const TARIFA = [['MATRÍCULA CICLO I', 321]];
  /** Descuentos disponibles: [id, nombre, condición, %]. */
  const DESCUENTOS = [
    ['pronto', 'Descuento pronto pago', 'Pago completo antes del inicio de clases.', 5],
    ['convenio', 'Convenio empresarial', 'Alumno derivado por una empresa con convenio vigente.', 10],
    ['hermanos', 'Descuento por hermanos', 'Hermano matriculado en el periodo vigente.', 8],
    ['excelencia', 'Beca por excelencia académica', 'Primer puesto del colegio de procedencia.', 15],
    ['egresado', 'Descuento egresado', 'Egresado de un programa de la institución.', 7],
  ];
  const NRO_INICIAL = 19008097;
  const SERVICIOS = ['PRODUCT', 'SERVICE'];
  const EMPRESAS = [['', '[Ninguno]', ''], ['alicorp', 'ALICORP S.A.A.', 'CONV-2019-014'], ['backus', 'UNIÓN DE CERVECERÍAS BACKUS Y JOHNSTON S.A.A.', 'CONV-2019-022'], ['interbank', 'BANCO INTERNACIONAL DEL PERÚ - INTERBANK', 'CONV-2019-031']];
  const CONDICIONES = ['CUOTAS', 'CONTADO'];
  const CUOTAS = ['2', '3', '4', '5'];
  const PRONTO_PAGO = 5; // % del descuento pronto pago (solo al contado)

  const interesado = (cod) => INTERESADOS.find((x) => x.cod === cod) || null;
  const promocion = (key) => PROMOCIONES.find((x) => x.key === key) || null;
  const promLabel = (p) => '[' + p.id + '] ' + p.nombre;
  const secLabel = (x) => '[' + x[0] + '] ' + x[1];

  function vm(s) {
    const int = interesado(s.pinInt);
    const prom = int ? promocion(s.pinProm) : null;
    const sec = prom ? prom.secciones.find((x) => x[0] === s.pinSec) || null : null;
    const off = s.pinOff || {};
    const cursos = sec ? prom.cursos : [];
    const marcados = cursos.filter((c) => !off[c[0]]);
    const desc = s.pinDesc || {};
    const tarifa = TARIFA.reduce((a, t) => a + t[1], 0);
    const listo = !!(int && prom && sec && marcados.length);
    const conv = !!s.pinConv;
    const emp = conv ? EMPRESAS.find((e) => e[0] === s.pinEmp) || EMPRESAS[0] : EMPRESAS[0];
    const cond = s.pinCond || 'CUOTAS';
    const cuotas = cond === 'CUOTAS' ? s.pinCuotas || '' : '';
    const descOn = !!s.pinDescOn;
    const descNombres = DESCUENTOS.filter((d) => desc[d[0]]).map((d) => d[1] + ' ' + d[3] + ' %');
    const primera = !sec ? '' : cond === 'CONTADO' ? soles(tarifa * (1 - PRONTO_PAGO / 100)) : cuotas ? soles(tarifa / Number(cuotas)) : '';
    return {
      int, prom, sec, cursos, marcados, off, desc, tarifa, listo, nro: s.pinNro || '', grabado: !!s.pinNro, tab: s.pinTab || 'cursos',
      serv: s.pinServ || 'PRODUCT', conv, emp, cond, cuotas, descOn, descNombres, primera,
      pronto: cond === 'CONTADO' && sec ? 'PRONTO PAGO ' + PRONTO_PAGO + ' %' : '',
      sep: !!s.pinSep, pre: !!s.pinPre,
    };
  }

  /* ------------------------- Vistas ------------------------- */
  const sq = (action, enabled, label, contenido) =>
    '<button type="button" class="btn btn--medium btn--secondary pin-dots" aria-label="' + esc(label) + '" title="' + esc(label) + '"' +
    (enabled ? ' data-click="' + action + '"' : ' disabled') + '>' + (contenido || '<span aria-hidden="true">…</span>') + '</button>';
  const input = (id, valor, label) =>
    '<input id="' + id + '" class="input pin-ro" type="text" value="' + esc(valor || '') + '" disabled title="' + esc(valor || '') + '"' + (label ? ' aria-label="' + esc(label) + '"' : '') + '>';
  /** Campo de solo lectura con botones cuadrados opcionales a la derecha. */
  const ro = (id, label, valor, span, botones, cls) =>
    '<div class="' + App.cx('field pin-f', 'pin-s' + span, cls) + '"><label for="' + id + '">' + esc(label) + '</label>' +
    (botones ? '<div class="pin-with">' + input(id, valor) + botones + '</div>' : input(id, valor)) + '</div>';
  const sel = (id, label, valor, opciones, span, action, disabled) =>
    '<label class="' + App.cx('field pin-f', 'pin-s' + span) + '">' + esc(label) +
    App.PSelect.render({ id: id, value: valor, options: opciones, height: 44, onChange: action, disabled: !!disabled }) + '</label>';
  const ck = (on, label, action, enabled) =>
    '<button type="button" role="checkbox" class="check-toggle pin-ck" aria-checked="' + on + '"' + (enabled ? ' data-click="' + action + '"' : ' disabled') + '>' + App.ui.ck(on) + esc(label) + '</button>';
  /** Casilla que encabeza un campo (Convenio, Descuento). */
  const ckCampo = (id, on, label, action, enabled, valor, botones, span) =>
    '<div class="' + App.cx('field pin-f', 'pin-s' + span) + '">' + ck(on, label, action, enabled) +
    '<div class="pin-with">' + input(id, valor, label) + botones + '</div></div>';
  /** Casilla sola, alineada a la altura de los inputs. */
  const ckSolo = (on, label, action, enabled, span) =>
    '<div class="' + App.cx('field pin-f pin-f--ck', 'pin-s' + span) + '"><span class="pin-f__sp" aria-hidden="true">&nbsp;</span><div class="pin-ckbox">' + ck(on, label, action, enabled) + '</div></div>';
  const opts = (lista) => lista.map((x) => ({ value: x, label: x }));

  function datos(v) {
    const libre = !v.grabado;
    const lapiz = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/></svg>';
    return (
      '<section class="module-card pin-card" aria-label="Datos de la pre-matrícula"><div class="pin-form">' +
      // Fila 1
      '<div class="pin-row">' +
      ro('pin-nro', 'No. de Matrícula', v.nro, 2, sq('', false, 'Buscar matrícula'), v.nro ? 'pin-nro is-ok' : 'pin-nro') +
      sel('pin-serv', 'Servicio', v.serv, opts(SERVICIOS), 2, 'pin.set:pinServ', !libre) +
      ro('pin-est', 'Estado', 'REGISTRADO', 2) +
      ckCampo('pin-conv', v.conv, 'Convenio', 'pin.conv', libre, v.emp[2], sq('', false, 'Buscar convenio'), 3) +
      sel('pin-emp', 'Empresa', v.emp[0], EMPRESAS.map((e) => ({ value: e[0], label: e[1] })), 3, 'pin.set:pinEmp', !v.conv || !libre) +
      '</div>' +
      // Fila 2
      '<div class="pin-row">' +
      ro('pin-cod', 'Código', v.int ? v.int.cod : '', 2) +
      ro('pin-int', 'Apellidos y nombres', v.int ? v.int.nom : '', 4, sq('pin.abrir:int', libre, 'Buscar interesado') + sq('', false, 'Editar interesado', lapiz)) +
      ro('pin-pronto', 'Descuento pronto pago', v.pronto, 3, sq('', false, 'Buscar descuento pronto pago')) +
      ckCampo('pin-desc', v.descOn, 'Descuento', 'pin.descOn', libre, v.descOn ? v.descNombres.join(', ') : '', sq('pin.verDesc', v.descOn && libre, 'Elegir descuentos'), 3) +
      '</div>' +
      // Fila 3
      '<div class="pin-row">' +
      ro('pin-prom', 'Promoción', v.prom ? promLabel(v.prom) : '', 3, sq('pin.abrir:prom', !!v.int && libre, 'Buscar promoción')) +
      ro('pin-sec', 'Sección', v.sec ? secLabel(v.sec) : '', 3, sq('pin.abrir:sec', !!v.prom && libre, 'Buscar sección')) +
      ro('pin-ini', 'Ini. de clases', v.sec ? v.sec[3] : '', 2) +
      ro('pin-fin', 'Fin de clases', v.sec ? v.sec[4] : '', 2) +
      ro('pin-hor', 'Horario', v.sec ? v.sec[2] : '', 2) +
      '</div>' +
      // Fila 4
      '<div class="pin-row">' +
      sel('pin-cond', 'Condición Pago', v.cond, opts(CONDICIONES), 2, 'pin.set:pinCond', !libre) +
      sel('pin-cuotas', 'Nro. Cuotas', v.cuotas, [{ value: '', label: '[Ninguno]' }].concat(opts(CUOTAS)), 2, 'pin.set:pinCuotas', v.cond !== 'CUOTAS' || !libre) +
      ckSolo(v.sep, 'Separación de vacante', 'pin.tog:pinSep', libre, 2) +
      '<div class="field pin-f pin-f--ck pin-s2"><span class="pin-f__sp" aria-hidden="true">&nbsp;</span><div class="pin-counter">Counter Propietario: <strong>' + esc(v.int ? v.int.counter : '') + '</strong></div></div>' +
      ro('pin-primera', 'Primera Cuota', v.primera, 2) +
      ckSolo(v.pre, 'Pre Pago', 'pin.tog:pinPre', libre, 2) +
      '</div>' +
      '</div></section>'
    );
  }

  function tabs(v) {
    const t = [['cursos', 'Cursos Preinscritos', v.sec ? v.marcados.length : null], ['pagante', 'Pagante', null]];
    return (
      '<div class="tabs pin-tabs" role="tablist" aria-label="Detalle de la pre-matrícula">' +
      t.map(([id, label, n]) => {
        const on = v.tab === id;
        return (
          '<button type="button" role="tab" id="pin-tab-' + id + '" aria-controls="pin-panel" aria-selected="' + on + '" class="' + App.cx('tabs__tab', on && 'is-on') + '" data-click="pin.tab:' + id + '">' +
          esc(label) + (n != null ? '<span class="tabs__count">(' + n + ')</span>' : '') + '</button>'
        );
      }).join('') + '</div>'
    );
  }

  const vacio = (txt) => '<div class="pin-empty">' + App.icon('book', 22) + '<span>' + esc(txt) + '</span></div>';

  function cursos(v) {
    if (!v.sec) return vacio('Elige el interesado, la promoción y la sección para ver los cursos del primer ciclo.');
    const todos = v.marcados.length === v.cursos.length;
    return (
      '<div class="pin-tblwrap"><div class="tbl-scroll"><table class="tbl tbl--compact pin-tbl"><thead><tr class="tbl__head">' +
      '<th class="pin-th-ck">' + App.ui.ckBtn(todos, { label: 'Marcar todos los cursos', click: 'pin.todos', disabled: v.grabado }) + '</th>' +
      '<th class="pin-th-cod">CÓDIGO</th><th>CURSO</th><th class="pin-th-cr">CRÉDITOS</th><th class="pin-th-ci">CICLO</th></tr></thead><tbody>' +
      v.cursos.map((c) => {
        const on = !v.off[c[0]];
        return (
          '<tr class="' + App.cx('tbl__row', on && 'is-on') + '" data-key="pin-c-' + c[0] + '">' +
          '<td class="pin-td-ck">' + App.ui.ckBtn(on, { label: 'Preinscribir ' + c[1], click: 'pin.curso:' + c[0], disabled: v.grabado }) + '</td>' +
          '<td class="tbl__cell tbl__cell--strong">' + c[0] + '</td><td class="tbl__cell" title="' + esc(c[1]) + '">' + esc(c[1]) + '</td>' +
          '<td class="tbl__cell tbl__cell--num pin-td-r">' + c[2] + '</td><td class="tbl__cell pin-td-ci">I</td></tr>'
        );
      }).join('') +
      '</tbody></table></div></div>' +
      '<p class="pin-note">' + v.marcados.length + ' de ' + v.cursos.length + ' cursos preinscritos · ' + v.marcados.reduce((a, c) => a + c[2], 0) + ' créditos</p>'
    );
  }

  function pagante(v) {
    if (!v.int) return vacio('Elige el interesado para ver la tarifa y los datos de facturación.');
    const i = v.int;
    const dato = (l, val) => '<div class="pin-dato"><span class="pin-dato__l">' + esc(l) + '</span><span class="pin-dato__v">' + esc(val) + '</span></div>';
    return (
      '<div class="pin-pag">' +
      '<div class="pin-box"><span class="pin-box__t">Tarifa a pagar</span>' +
      (v.sec
        ? TARIFA.map((t) => '<div class="pin-tar"><span>' + esc(t[0]) + '</span><span>' + soles(t[1]) + '</span></div>').join('') +
          '<div class="pin-tar pin-tar--total"><span>Total</span><strong>' + soles(v.tarifa) + '</strong></div>'
        : '<span class="pin-box__empty">Se calcula al elegir la sección.</span>') +
      '</div>' +
      '<div class="pin-box"><span class="pin-box__t">Datos de facturación</span><div class="pin-datos">' +
      dato('Comprobante', 'BOL — Boleta') + dato('Tipo de documento', 'DNI') + dato('Nro. de documento', i.dni) +
      dato('Dirección', i.dir) + dato('Distrito', i.dist) + dato('Teléfono', i.tel) +
      '</div></div></div>'
    );
  }

  /** Lista del modal «Descuentos disponibles»: marca sobre la selección temporal (pinDescTmp). */
  function descuentos(s, v) {
    const tmp = s.pinDescTmp || {};
    const q = norm(s.pinQ);
    const lista = q ? DESCUENTOS.filter((d) => norm(d[1] + ' ' + d[2]).includes(q)) : DESCUENTOS;
    if (!lista.length) return '<div class="empty-state empty-state--sm">No se encontraron descuentos.</div>';
    return (
      '<div class="pin-descs pin-descs--modal">' +
      lista.map((d) => {
        const on = !!tmp[d[0]];
        return (
          '<button type="button" role="checkbox" aria-checked="' + on + '" class="' + App.cx('pin-desc', on && 'is-on') + '"' + (v.grabado ? ' disabled' : ' data-key="pin-d-' + d[0] + '" data-click="pin.desc:' + d[0] + '"') + '>' +
          App.ui.ck(on) + '<span class="pin-desc__txt"><strong>' + esc(d[1]) + '</strong><span>' + esc(d[2]) + '</span></span>' +
          '<span class="pin-desc__pct">' + d[3] + ' %</span></button>'
        );
      }).join('') + '</div>'
    );
  }

  function detalle(v) {
    const body = v.tab === 'pagante' ? pagante(v) : cursos(v);
    return (
      '<section class="module-card pin-card pin-card--main" aria-label="Detalle">' +
      '<div class="pin-tabsbar">' + tabs(v) + '</div>' +
      '<div id="pin-panel" role="tabpanel" aria-labelledby="pin-tab-' + v.tab + '">' + body + '</div>' +
      '<div class="pin-foot">' +
      '<button type="button" class="btn btn--medium btn--secondary" data-click="pin.nuevo">' + App.icon('plus', 16) + 'Nuevo</button>' +
      (v.grabado ? '<span class="pin-foot__ok">' + App.icon('okCircle', 16) + 'Pre-matrícula grabada · No. ' + esc(v.nro) + '</span>' : '<span class="pin-foot__info">' + (v.listo ? 'Listo para grabar' : 'Completa interesado, promoción y sección') + '</span>') +
      '<button type="button" class="btn btn--medium btn--primary" ' + (v.listo && !v.grabado ? 'data-click="pin.grabar"' : 'disabled aria-disabled="true"') + '>' + App.icon('check', 16) + 'Grabar</button>' +
      '</div></section>'
    );
  }

  /* ------------------------- Ventanas ------------------------- */
  const modal = (key, titulo, sub, cuerpo, cls) =>
    '<div class="backdrop" data-key="pin-' + key + '" data-keydown="pin.modalKey"><div class="' + App.cx('modal modal--plain pin-modal', cls) + '" role="dialog" aria-modal="true" aria-labelledby="pin-' + key + '-t">' +
    '<div class="modal__head"><div class="pin-modal__titles"><span id="pin-' + key + '-t" class="modal__title">' + esc(titulo) + '</span><span class="modal__sub">' + sub + '</span></div>' +
    '<button type="button" class="close-btn close-btn--small" title="Cerrar" aria-label="Cerrar" data-click="pin.cerrar">' + App.icon('close', 18) + '</button></div>' +
    cuerpo + '</div></div>';
  const fila = (key, action, celdas, on) =>
    '<tr class="' + App.cx('tbl__row tbl__row--hover tbl__row--click', on && 'is-on') + '" tabindex="0" data-key="' + key + '" data-click="' + action + '" data-keydown="pin.filaKey" data-act="' + action + '">' + celdas + '</tr>';
  const buscar = (id, valor, ph, action) =>
    '<div class="search"><span class="search__icon">' + App.icon('search', 17, { stroke: 'var(--color-gray-500)' }) + '</span>' +
    '<input id="' + id + '" class="search__input" type="text" autocomplete="off" value="' + esc(valor || '') + '" placeholder="' + esc(ph) + '" aria-label="' + esc(ph) + '" data-input="' + action + '"></div>';

  function modalInteresado(s, v) {
    const q = norm(s.pinQ);
    const lista = q ? INTERESADOS.filter((x) => norm(x.cod + ' ' + x.nom + ' ' + x.dni).includes(q)) : INTERESADOS;
    return modal('int', 'Buscar interesado', 'Postulantes registrados previamente.',
      '<div class="pin-modal__search">' + buscar('pin-q', s.pinQ, 'Código, apellidos y nombres o DNI', 'pin.q') + '</div>' +
      '<div class="pin-modal__body"><div class="tbl-scroll"><table class="tbl tbl--compact pin-mtbl"><thead><tr class="tbl__head"><th class="pin-mth-1">CÓDIGO</th><th>APELLIDOS Y NOMBRES</th><th class="pin-mth-2">DNI</th></tr></thead><tbody>' +
      lista.map((x) => fila('pin-i-' + x.cod, 'pin.elegirInt:' + x.cod,
        '<td class="tbl__cell tbl__cell--strong pin-mtd-1">' + x.cod + '</td><td class="tbl__cell">' + esc(x.nom) + '</td><td class="tbl__cell tbl__cell--num">' + x.dni + '</td>',
        v.int && v.int.cod === x.cod)).join('') +
      '</tbody></table></div>' + (lista.length ? '' : '<div class="empty-state empty-state--sm">No se encontraron interesados.</div>') + '</div>');
  }

  function modalPromocion(s, v) {
    const f = Object.assign({ sede: 'LIMA - PUEBLO LIBRE', div: 'CARRERA PROFESIONAL', prog: 'CARRERAS PROFESIONALES', per: '2019-I', ciclo: 'I', q: '' }, s.pinPF);
    const q = norm(f.q);
    const lista = PROMOCIONES.filter((p) => p.sede === f.sede && p.div === f.div && p.prog === f.prog && p.per === f.per && p.ciclo === f.ciclo && (!q || norm(p.id + ' ' + p.nombre).includes(q)));
    const sel = (id, label, val, lista2) =>
      '<label class="field">' + label + App.PSelect.render({ id: 'pin-pf-' + id, value: val, options: lista2.map((x) => ({ value: x, label: x })), height: 40, onChange: 'pin.pf:' + id }) + '</label>';
    return modal('prom', 'Búsqueda de promociones', 'Elige la carrera / promoción del interesado.',
      '<div class="pin-pf">' + sel('sede', 'Sede', f.sede, SEDES) + sel('div', 'División', f.div, DIVISIONES) + sel('prog', 'Programa', f.prog, PROGRAMAS) +
      sel('per', 'Periodo', f.per, PERIODOS) + sel('ciclo', 'Ciclo', f.ciclo, CICLOS) +
      '<label class="field pin-pf__q">Texto de búsqueda' + buscar('pin-pf-q', f.q, 'Código o nombre de la promoción', 'pin.pfq') + '</label></div>' +
      '<div class="pin-modal__body"><div class="tbl-scroll"><table class="tbl tbl--compact pin-mtbl"><thead><tr class="tbl__head"><th class="pin-mth-p">PROMOCIÓN</th><th>CARRERA</th><th class="pin-mth-2">PERIODO</th></tr></thead><tbody>' +
      lista.map((p) => fila('pin-p-' + p.n, 'pin.elegirProm:' + p.n,
        '<td class="tbl__cell tbl__cell--strong pin-mtd-1">' + esc(p.id) + '</td><td class="tbl__cell" title="' + esc(p.nombre) + '">' + esc(p.nombre) + '</td><td class="tbl__cell">' + esc(p.per) + '</td>',
        v.prom && v.prom.key === p.key)).join('') +
      '</tbody></table></div>' + (lista.length ? '' : '<div class="empty-state empty-state--sm">No hay promociones con estos filtros.</div>') + '</div>', 'pin-modal--wide');
  }

  function modalSeccion(s, v) {
    return modal('sec', 'Seleccionar sección', 'Promoción: <strong>' + esc(promLabel(v.prom)) + '</strong>',
      '<div class="pin-modal__body"><div class="tbl-scroll"><table class="tbl tbl--compact pin-mtbl"><thead><tr class="tbl__head"><th class="pin-mth-1">SECCIÓN</th><th class="pin-mth-a">AULA</th><th>HORARIO</th><th class="pin-mth-f">INICIO</th><th class="pin-mth-v">VACANTES</th></tr></thead><tbody>' +
      v.prom.secciones.map((x) => fila('pin-s-' + x[0], 'pin.elegirSec:' + x[0],
        '<td class="tbl__cell tbl__cell--strong pin-mtd-1">' + x[0] + '</td><td class="tbl__cell">' + x[1] + '</td><td class="tbl__cell">' + x[2] + '</td>' +
        '<td class="tbl__cell tbl__cell--num">' + x[3] + '</td><td class="tbl__cell tbl__cell--num pin-td-r">' + x[5] + '</td>',
        v.sec && v.sec[0] === x[0])).join('') +
      '</tbody></table></div></div>', 'pin-modal--wide');
  }

  function modalDescuentos(s, v) {
    return modal('desc', 'Descuentos disponibles', 'Elige uno o más descuentos para la pre-matrícula.',
      '<div class="pin-modal__search">' + buscar('pin-dq', s.pinQ, 'Buscar descuento', 'pin.q') + '</div>' +
      '<div class="pin-modal__body">' + descuentos(s, v) + '</div>' +
      '<div class="modal__foot">' +
      '<button type="button" class="btn btn--medium btn--secondary" data-click="pin.cerrar">Cancelar</button>' +
      '<button type="button" class="btn btn--medium btn--primary" data-click="pin.aplicarDesc">Aplicar descuento</button></div>');
  }

  function confirmacion(v) {
    const row = (l, val) => '<div class="confirm__row"><dt>' + esc(l) + '</dt><dd>' + esc(val) + '</dd></div>';
    const ds = DESCUENTOS.filter((d) => v.desc[d[0]]).map((d) => d[1] + ' (' + d[3] + ' %)');
    return App.ui.dialogo({
      key: 'pin-confirm', tipo: 'marca', icon: 'question', ancho: true,
      titulo: '¿Desea grabar la pre-matrícula?', desc: '<strong>' + esc(v.int.nom) + '</strong>', nota: 'Revisa el resumen antes de continuar.',
      extra: '<dl class="confirm__summary">' +
        row('Interesado', v.int.cod + ' — ' + v.int.nom) + row('Promoción', promLabel(v.prom)) + row('Sección', secLabel(v.sec)) +
        row('Horario', v.sec[2]) + row('Clases', v.sec[3] + ' al ' + v.sec[4]) +
        row('Cursos preinscritos', v.marcados.length + ' de ' + v.cursos.length) + row('Tarifa', soles(v.tarifa)) +
        row('Condición de pago', v.cond + (v.cond === 'CUOTAS' ? ' · ' + (v.cuotas ? v.cuotas + ' cuotas' : 'sin cuotas') : '') + (v.primera ? ' · 1.ª cuota ' + v.primera : '')) +
        row('Comprobante', 'BOL — Boleta · DNI ' + v.int.dni) + row('Descuentos', ds.length ? ds.join(', ') : 'Ninguno') + '</dl>',
      no: ['No', 'pin.no'], si: ['Sí', 'pin.si'],
    });
  }

  function aviso() {
    return (
      '<div class="backdrop" data-key="pin-aviso" data-keydown="pin.avisoKey"><div class="confirm confirm--marca pin-dlg" role="alertdialog" aria-modal="true" aria-labelledby="pin-aviso-t">' +
      '<span class="confirm__icon">' + App.icon('info', 28) + '</span>' +
      '<span id="pin-aviso-t" class="confirm__title pin-dlg__msg">El registro ha sido grabado satisfactoriamente</span>' +
      '<div class="confirm__actions pin-dlg__actions"><button type="button" id="pin-aviso-ok" class="btn btn--medium btn--primary" data-click="pin.aceptar">Aceptar</button></div>' +
      '</div></div>'
    );
  }

  function ventanas(s, v) {
    if (s.pinAviso) return aviso();
    if (s.pinConfirm && v.listo) return confirmacion(v);
    if (s.pinModal === 'int') return modalInteresado(s, v);
    if (s.pinModal === 'prom' && v.int) return modalPromocion(s, v);
    if (s.pinModal === 'sec' && v.prom) return modalSeccion(s, v);
    if (s.pinModal === 'desc') return modalDescuentos(s, v);
    return '';
  }

  function render(s) {
    const v = vm(s);
    return (
      '<div data-key="pre-inscripcion-mejorada">' +
      App.ui.crumbs(['Inicio', 'Matrícula'], 'Pre Inscripción / Alumnos Nuevos') +
      App.ui.pageHead('Pre Inscripción / Alumnos Nuevos', 'Registro de pre-matrícula para alumnos ingresantes mediante selección de interesado, promoción, sección y condiciones de pago.') +
      datos(v) + detalle(v) + ventanas(s, v) +
      '</div>'
    );
  }

  /* ------------------------- Acciones ------------------------- */
  const LIMPIO = { pinInt: null, pinProm: null, pinSec: null, pinModal: null, pinQ: '', pinTab: 'cursos', pinOff: {}, pinDesc: {}, pinConfirm: false, pinAviso: false, pinNro: '',
    pinServ: 'PRODUCT', pinConv: false, pinEmp: '', pinDescOn: false, pinCond: 'CUOTAS', pinCuotas: '', pinSep: false, pinPre: false };
  const enfocar = (sel) => window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
    const el = document.querySelector(sel);
    if (el) el.focus();
  }));

  App.actions.register({
    'pin.set': (ctx) => store().set({ [ctx.arg]: ctx.value }),
    'pin.tog': (ctx) => store().set({ [ctx.arg]: !store().get()[ctx.arg] }),
    // Convenio habilita Empresa; al desmarcarlo se quita la empresa.
    'pin.conv': () => { const on = !store().get().pinConv; store().set(on ? { pinConv: true } : { pinConv: false, pinEmp: '' }); },
    // Descuento habilita su «…», que abre el modal «Descuentos disponibles».
    'pin.descOn': () => {
      const on = !store().get().pinDescOn;
      if (on) { store().set({ pinDescOn: true }); App.actions.run('pin.verDesc'); }
      else store().set({ pinDescOn: false, pinDesc: {} });
    },
    'pin.verDesc': () => {
      store().set((st) => ({ pinModal: 'desc', pinQ: '', pinDescTmp: Object.assign({}, st.pinDesc) }));
      enfocar('#pin-dq');
    },
    'pin.aplicarDesc': () => store().set((st) => ({ pinDesc: Object.assign({}, st.pinDescTmp), pinModal: null })),
    'pin.abrir': (ctx) => {
      store().set({ pinModal: ctx.arg, pinQ: '' });
      enfocar(ctx.arg === 'int' ? '#pin-q' : ctx.arg === 'prom' ? '#pin-pf-q' : '.pin-modal .tbl__row');
    },
    'pin.cerrar': () => store().set({ pinModal: null }),
    'pin.modalKey': (ctx) => { if (ctx.ev.key === 'Escape') store().set({ pinModal: null }); },
    'pin.filaKey': (ctx) => {
      if (ctx.ev.key === 'Enter' || ctx.ev.key === ' ') { ctx.ev.preventDefault(); App.actions.run(ctx.data.act); }
    },
    'pin.q': (ctx) => store().set({ pinQ: ctx.value }),
    'pin.pf': (ctx) => store().set({ pinPF: Object.assign({}, store().get().pinPF, { [ctx.arg]: ctx.value }) }),
    'pin.pfq': (ctx) => store().set({ pinPF: Object.assign({}, store().get().pinPF, { q: ctx.value }) }),
    // Cada elección reinicia lo que depende de ella.
    'pin.elegirInt': (ctx) => store().set({ pinInt: ctx.arg, pinProm: null, pinSec: null, pinOff: {}, pinModal: null }),
    'pin.elegirProm': (ctx) => store().set({ pinProm: PROMOCIONES[Number(ctx.arg)].key, pinSec: null, pinOff: {}, pinModal: null }),
    'pin.elegirSec': (ctx) => store().set({ pinSec: ctx.arg, pinOff: {}, pinModal: null, pinTab: 'cursos' }),
    'pin.tab': (ctx) => store().set({ pinTab: ctx.arg }),
    'pin.curso': (ctx) => {
      const off = Object.assign({}, store().get().pinOff);
      off[ctx.arg] = !off[ctx.arg];
      store().set({ pinOff: off });
    },
    'pin.todos': () => {
      const v = vm(store().get());
      const todos = v.marcados.length === v.cursos.length;
      const off = {};
      if (todos) v.cursos.forEach((c) => { off[c[0]] = true; });
      store().set({ pinOff: off });
    },
    'pin.desc': (ctx) => {
      const d = Object.assign({}, store().get().pinDescTmp);
      d[ctx.arg] = !d[ctx.arg];
      store().set({ pinDescTmp: d });
    },
    'pin.grabar': () => {
      const v = vm(store().get());
      if (!v.listo || v.grabado) return;
      store().set({ pinConfirm: true });
    },
    'pin.no': () => store().set({ pinConfirm: false }),
    'pin.si': () => {
      const seq = store().get().pinSeq || 0;
      store().set({ pinConfirm: false, pinAviso: true, pinNro: String(NRO_INICIAL + seq), pinSeq: seq + 1 });
      enfocar('#pin-aviso-ok');
    },
    'pin.aceptar': () => store().set({ pinAviso: false }),
    'pin.avisoKey': (ctx) => { if (ctx.ev.key === 'Escape') store().set({ pinAviso: false }); },
    'pin.nuevo': () => store().set(Object.assign({}, LIMPIO)),
  });

  App.preInscripcionMejorada = { render };
})();
