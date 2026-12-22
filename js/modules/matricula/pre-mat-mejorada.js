/**
 * Matrícula › Pre Matrícula · Vista mejorada.
 * El operador busca a un alumno antiguo (repitente o que retoma estudios, por lo general desde un ticket),
 * consulta su pre-matrícula, ajusta cursos, sección o cuotas, graba para generar la orden de pago y
 * comprueba que «Matriculado» pase a SI cuando el pago se registra. Solo se muestra con «Vista mejorada»;
 * la Propuesta UX de este submódulo no cambia. Reutiliza los estilos de formulario de
 * pre-inscripcion-mejorada.css (pin-*) y los filtros de cabecera de carga-habil-mejorada.css (chm-*).
 * En Angular: PreMatriculaMejoradaComponent.
 *
 * Flujo: «…» Código Alumno → modal de búsqueda → se carga la ficha (solo lectura) → Editar habilita cursos,
 *        sección, forma de pago y cuotas → Grabar (confirmación) genera la orden de pago · Deshacer descarta
 *        los cambios · Anular (confirmación) · Ver detalles de Cuotas (cronograma; registrar pago de la
 *        primera cuota → Matriculado SI) · Cambiar Promoción Beca · Vincular (ticket).
 *
 * Estado: pmaAlu, pmaModal ('alu' | 'sec' | 'cuotas' | 'beca' | 'vinc'), pmaQ, pmaTab, pmaEdit, pmaSnap,
 *         pmaSec, pmaOff { [curso]: true }, pmaServ, pmaForma, pmaCuotas, pmaConv, pmaEmp, pmaSocio, pmaDesc,
 *         pmaBeca, pmaPagado, pmaAnulado, pmaOrden, pmaSeq, pmaTicket, pmaFlt, pmaFOpen,
 *         pmaConfirm ('grabar' | 'anular'), pmaAviso, pmaBecaSel, pmaTk, pmaTkObs.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const store = () => App.ctx.store;
  const norm = (t) => App.format.norm(String(t || '').trim());
  const soles = (n) => 'S/ ' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  /* ------------------------- Datos de demostración ------------------------- */
  const PROMO = '[PL.0002.I.2019-I] ADMINISTRACIÓN DE NEGOCIOS';
  /** Secciones de la promoción: [código, aula, horario, inicio, fin, vacantes, desplazamiento del código de horario]. */
  const SECCIONES = [
    ['I.01.2019-I', 'AULA-PL54', 'Lun a Vie 07:00 - 10:15', '08/04/2019', '17/06/2019', 4, 0],
    ['I.02.2019-I', 'AULA-PL55', 'Lun a Vie 10:20 - 13:35', '08/04/2019', '17/06/2019', 11, 1],
    ['I.03.2019-I', 'AULA-PL60', 'Lun a Vie 19:00 - 22:15', '08/04/2019', '17/06/2019', 7, 2],
  ];
  /** Cursos de la promoción: [código, curso, número base del horario]. */
  const CURSOS = [
    ['00001', 'TÉCNICAS DE COMUNICACIÓN', 900], ['00002', 'LÓGICA Y FUNCIONES', 912], ['00003', 'CULTURA FÍSICA Y DEPORTE', 930],
    ['00004', 'INFORMÁTICA E INTERNET', 936], ['00006', 'GESTIÓN DE PROCESO ADMINISTRATIVO', 926], ['00013', 'FUNDAMENTOS DE FINANZAS', 738],
    ['00015', 'FUNDAMENTOS DE MARKETING', 834], ['00019', 'PROCEDIMIENTOS CONTABLES', 898],
  ];
  /** Alumnos con pre-matrícula en el periodo. rep: cursos que lleva como REPITENTE. */
  const ALUMNOS = [
    { cod: 'PL74120021', nom: 'PINEDA CASTAÑEDA LIAM', nro: '19008097', cond: 'PROMOVIDO', counter: 'MOTALUERAJIM', cuotas: '6', pagado: false, rep: [], dni: '72845196', dir: 'Av. Brasil 2280, Dpto. 401', dist: 'PUEBLO LIBRE', tel: '987 654 321' },
    { cod: 'PL74120034', nom: 'HUAMÁN SOTO RENATO ALONSO', nro: '19008112', cond: 'REPITENTE', counter: 'SALASROMEROR', cuotas: '6', pagado: true, rep: ['00002', '00013'], dni: '71563248', dir: 'Jr. Huáscar 1150', dist: 'JESÚS MARÍA', tel: '956 321 478' },
    { cod: 'PL73980017', nom: 'LÓPEZ VARGAS CAMILA ANDREA', nro: '19007854', cond: 'REINGRESANTE', counter: 'MOTALUERAJIM', cuotas: '4', pagado: false, rep: [], dni: '70985214', dir: 'Calle Los Olivos 245', dist: 'MAGDALENA DEL MAR', tel: '912 456 789' },
    { cod: 'PL74120058', nom: 'QUISPE HUAMÁN DIEGO ARTURO', nro: '19008135', cond: 'PROMOVIDO', counter: 'VEGALOZANOP', cuotas: '6', pagado: false, rep: [], dni: '71236548', dir: 'Av. La Marina 3015', dist: 'SAN MIGUEL', tel: '945 789 123' },
  ];
  const TARIFA = 321; // monto de cada cuota (pensión)
  const SERVICIOS = ['PRODUCTO', 'CURSO'];
  const FORMAS = ['CUOTAS', 'CONTADO'];
  const NCUOTAS = ['2', '3', '4', '5', '6'];
  const EMPRESAS = [['', '[Ninguno]', ''], ['alicorp', 'ALICORP S.A.A.', 'CONV-2019-014'], ['backus', 'UNIÓN DE CERVECERÍAS BACKUS Y JOHNSTON S.A.A.', 'CONV-2019-022'], ['interbank', 'BANCO INTERNACIONAL DEL PERÚ - INTERBANK', 'CONV-2019-031']];
  const SOCIO = 'ASOCIACIÓN DE EGRESADOS - 10 %';
  const DESCUENTO = 'DESCUENTO POR HERMANOS - 8 %';
  /** Becas: [id, nombre, % de descuento sobre las cuotas]. */
  const BECAS = [['', 'Sin beca', 0], ['media', 'Media beca', 50], ['excelencia', 'Beca excelencia académica', 30], ['integral', 'Beca integral', 100]];
  const VENCE = ['05/04/2019', '05/05/2019', '05/06/2019', '05/07/2019', '05/08/2019', '05/09/2019'];
  const OPC = { sel: [['todos', 'Todos'], ['si', 'Seleccionados'], ['no', 'No seleccionados']] };
  /** Campos que Editar puede cambiar y Deshacer restaura. */
  const EDITABLES = ['pmaSec', 'pmaOff', 'pmaServ', 'pmaForma', 'pmaCuotas', 'pmaConv', 'pmaEmp', 'pmaSocio', 'pmaDesc', 'pmaBeca'];

  const alumno = (cod) => ALUMNOS.find((a) => a.cod === cod) || null;
  const lapiz = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/></svg>';
  const svg = (d) => '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  const ICO = {
    undo: svg('<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>'),
    link: svg('<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>'),
  };

  function vm(s) {
    const a = alumno(s.pmaAlu);
    const sec = a ? SECCIONES.find((x) => x[0] === s.pmaSec) || SECCIONES[0] : null;
    const off = s.pmaOff || {};
    const cursos = a ? CURSOS.map((c) => ({ cod: c[0], nom: c[1], cond: a.rep.includes(c[0]) ? 'REPITENTE' : 'REGULAR', hor: c[0] + '.18.' + (c[2] + sec[6]) + ' - Facilitador - Ambiente', on: !off[c[0]] })) : [];
    const forma = s.pmaForma || 'CUOTAS';
    const cuotas = a && forma === 'CUOTAS' ? s.pmaCuotas || '' : '';
    const conv = !!s.pmaConv;
    const emp = conv ? EMPRESAS.find((e) => e[0] === s.pmaEmp) || EMPRESAS[0] : EMPRESAS[0];
    const beca = BECAS.find((b) => b[0] === (s.pmaBeca || '')) || BECAS[0];
    const marcados = cursos.filter((c) => c.on);
    const total = TARIFA * 6 * (1 - beca[2] / 100);
    const n = forma === 'CONTADO' ? 1 : Number(cuotas) || 0;
    const anulado = !!s.pmaAnulado;
    return {
      a, sec, cursos, marcados, off, forma, cuotas, conv, emp, beca, total, n,
      serv: s.pmaServ || 'PRODUCTO', socio: !!s.pmaSocio, desc: !!s.pmaDesc,
      edit: !!(a && s.pmaEdit && !anulado), anulado, pagado: !!s.pmaPagado, tab: s.pmaTab || 'cursos',
      orden: s.pmaOrden || '', ticket: s.pmaTicket || '',
      cronograma: n ? Array.from({ length: n }, (_, i) => ({ nro: i + 1, vence: VENCE[i] || '', monto: total / n, pagada: i === 0 && !!s.pmaPagado })) : [],
    };
  }

  /* ------------------------- Formulario (4 filas) ------------------------- */
  const sq = (action, enabled, label, contenido) =>
    '<button type="button" class="btn btn--medium btn--secondary pin-dots" aria-label="' + esc(label) + '" title="' + esc(label) + '"' +
    (enabled ? ' data-click="' + action + '"' : ' disabled') + '>' + (contenido || '<span aria-hidden="true">…</span>') + '</button>';
  const input = (id, valor, label, cls) =>
    '<input id="' + id + '" class="' + App.cx('input pin-ro', cls) + '" type="text" value="' + esc(valor || '') + '" disabled title="' + esc(valor || '') + '"' + (label ? ' aria-label="' + esc(label) + '"' : '') + '>';
  const ro = (id, label, valor, botones) =>
    '<div class="field pin-f"><label for="' + id + '">' + esc(label) + '</label>' +
    (botones ? '<div class="pin-with">' + input(id, valor) + botones + '</div>' : input(id, valor)) + '</div>';
  const sel = (id, label, valor, opciones, action, disabled) =>
    '<label class="field pin-f">' + esc(label) +
    App.PSelect.render({ id: id, value: valor, options: opciones, height: 44, onChange: action, disabled: !!disabled }) + '</label>';
  const ckCampo = (id, on, label, action, enabled, valor, botones) =>
    '<div class="field pin-f">' +
    '<button type="button" role="checkbox" class="check-toggle pin-ck" aria-checked="' + on + '"' + (enabled ? ' data-click="' + action + '"' : ' disabled') + '>' + App.ui.ck(on) + esc(label) + '</button>' +
    '<div class="pin-with">' + input(id, valor, label) + botones + '</div></div>';
  const opts = (lista) => lista.map((x) => ({ value: x, label: x }));

  function datos(v) {
    const a = v.a;
    const matric = !a ? '' : v.anulado ? ['ko', 'NO'] : v.pagado ? ['ok', 'SI'] : ['warning', 'NO'];
    return (
      '<section class="module-card pin-card" aria-label="Ficha de pre-matrícula"><div class="pin-form">' +
      // Fila 1
      '<div class="pin-row pma-r1">' +
      ro('pma-cod', 'Código Alumno', a ? a.cod : '', sq('pma.abrir:alu', !v.edit, 'Buscar alumno')) +
      '<div class="field pin-f"><label for="pma-nom">Apellidos y nombres</label><div class="pin-with">' +
      input('pma-nom', a ? a.nom : '') + input('pma-nro', a ? a.nro : '', 'Número de matrícula', 'pma-nro') + sq('', false, 'Editar datos del alumno', lapiz) +
      '</div></div>' +
      sel('pma-serv', 'Servicio', v.serv, opts(SERVICIOS), 'pma.set:pmaServ', !v.edit) +
      ro('pma-est', 'Estado', a ? (v.anulado ? 'ANULADO' : 'NORMAL') : '') +
      '</div>' +
      // Fila 2
      '<div class="pin-row pma-r2">' +
      ro('pma-prom', 'Promoción', a ? PROMO : '') +
      ro('pma-sec', 'Sección', a ? '[' + v.sec[0] + '] ' + v.sec[1] : '', sq('pma.abrir:sec', v.edit, 'Cambiar sección')) +
      ro('pma-per', 'Periodo', a ? '2019-I' : '', sq('', false, 'El periodo lo define la promoción', App.icon('calendar', 16))) +
      ro('pma-fec', 'Fecha de clases', a ? v.sec[3] + ' - ' + v.sec[4] : '') +
      ro('pma-hor', 'Horario', a ? v.sec[2] : '') +
      '</div>' +
      // Fila 3
      '<div class="pin-row pma-r3">' +
      sel('pma-forma', 'Forma de Pago', v.forma, opts(FORMAS), 'pma.set:pmaForma', !v.edit) +
      sel('pma-cuotas', 'Nro. Cuotas', v.cuotas, [{ value: '', label: '[Ninguno]' }].concat(opts(NCUOTAS)), 'pma.set:pmaCuotas', !v.edit || v.forma !== 'CUOTAS') +
      ro('pma-coord', 'Coordinador', '') +
      ro('pma-cond', 'Tipo de Condición', a ? a.cond : '') +
      ro('pma-primera', 'Primera Cuota', a ? (v.pagado ? 'PAGADO' : 'PENDIENTE') : '') +
      '<div class="field pin-f"><span class="pma-lbl" id="pma-mat-l">Matriculado</span>' +
      '<div class="pma-badgebox" role="status" aria-labelledby="pma-mat-l">' + (matric ? '<span class="chip chip--estado chip--' + matric[0] + ' pma-badge">' + matric[1] + '</span>' : '') + '</div></div>' +
      '</div>' +
      // Fila 4
      '<div class="pin-row pma-r4">' +
      ckCampo('pma-conv', v.conv, 'Convenio', 'pma.conv', v.edit, v.emp[2], sq('', false, 'Buscar convenio')) +
      ckCampo('pma-socio', v.socio, 'Socio', 'pma.tog:pmaSocio', v.edit, v.socio ? SOCIO : '', sq('', false, 'Buscar socio')) +
      ckCampo('pma-desc', v.desc, 'Descuento', 'pma.tog:pmaDesc', v.edit, v.desc ? DESCUENTO : '', sq('', false, 'Buscar descuento')) +
      sel('pma-emp', 'Empresa', v.emp[0], EMPRESAS.map((e) => ({ value: e[0], label: e[1] })), 'pma.set:pmaEmp', !v.edit || !v.conv) +
      ro('pma-counter', 'Counter Propietario', a ? a.counter : '') +
      '</div>' +
      '</div></section>'
    );
  }

  /* ------------------------- Pestañas ------------------------- */
  /** Cabecera con embudo de filtro; lead reemplaza al texto visible (casilla «marcar todos» en Sel). */
  function th(s, col, label, cls, lead) {
    const flt = s.pmaFlt || {};
    const op = OPC[col];
    const val = flt[col] || (op ? 'todos' : '');
    const activo = op ? val !== 'todos' : !!val.trim();
    const abierto = s.pmaFOpen === col;
    let pop = '';
    if (abierto) {
      pop = op
        ? '<div class="chm-fpop chm-fpop--opts pma-fpop--sel" role="menu" aria-label="Filtrar ' + esc(label) + '">' +
          op.map(([k, l]) =>
            '<button type="button" role="menuitemradio" aria-checked="' + (val === k) + '" class="' + App.cx('chm-fpop__opt', val === k && 'is-on') + '" data-click="pma.fSel:' + col + '|' + k + '">' +
            App.ui.radio(val === k) + esc(l) + '</button>').join('') + '</div>'
        : '<div class="chm-fpop" role="dialog" aria-label="Filtrar ' + esc(label) + '">' +
          '<input id="pma-f-' + col + '" class="input chm-fpop__input" type="text" autocomplete="off" placeholder="Contiene…" value="' + esc(val) + '" data-input="pma.fText:' + col + '" data-keydown="pma.fKey">' +
          '<div class="chm-fpop__foot">' + (val ? '<button type="button" class="link-btn" data-click="pma.fClear:' + col + '">Limpiar</button>' : '<span></span>') +
          '<button type="button" class="btn btn--primary btn--small" data-click="pma.fClose">Aplicar</button></div></div>';
    }
    return (
      '<th class="' + App.cx('chm-th', cls) + '"><span class="chm-th__in">' + (lead || esc(label)) +
      '<button type="button" class="' + App.cx('chm-fbtn', activo && 'is-active', abierto && 'is-open') + '" aria-label="Filtrar ' + esc(label) + '" aria-expanded="' + abierto + '" title="Filtrar" data-click="pma.fOpen:' + col + '">' +
      App.icon('filter', 12) + '</button></span>' + pop + '</th>'
    );
  }

  function filtrar(s, cursos) {
    const f = s.pmaFlt || {};
    const t = (k, val) => !f[k] || norm(val).includes(norm(f[k]));
    return cursos.filter((c) => (!f.sel || f.sel === 'todos' || (f.sel === 'si') === c.on) && t('cod', c.cod) && t('nom', c.nom) && t('cond', c.cond) && t('hor', c.hor));
  }

  const vacio = (txt) => '<div class="pin-empty">' + App.icon('book', 22) + '<span>' + esc(txt) + '</span></div>';

  function cursos(s, v) {
    if (!v.a) return vacio('Busca al alumno con el botón «…» de Código Alumno para ver sus cursos preinscritos.');
    const lista = filtrar(s, v.cursos);
    const todos = v.marcados.length === v.cursos.length;
    return (
      '<div class="pin-tblwrap"><div class="tbl-scroll"><table class="tbl tbl--compact pin-tbl pma-tbl"><thead><tr class="tbl__head">' +
      th(s, 'sel', 'SEL', 'pma-th-sel', App.ui.ckBtn(todos, { label: 'Marcar todos los cursos', click: 'pma.todos', disabled: !v.edit })) +
      th(s, 'cod', 'CÓDIGO', 'pma-th-cod') + th(s, 'nom', 'CURSO') + th(s, 'cond', 'TIPO DE CONDICIÓN', 'pma-th-cond') + th(s, 'hor', 'HORARIO', 'pma-th-hor') +
      '</tr></thead><tbody>' +
      lista.map((c) =>
        '<tr class="' + App.cx('tbl__row', c.on && 'is-on') + '" data-key="pma-c-' + c.cod + '">' +
        '<td class="pin-td-ck">' + App.ui.ckBtn(c.on, { label: 'Seleccionar ' + c.nom, click: 'pma.curso:' + c.cod, disabled: !v.edit }) + '</td>' +
        '<td class="tbl__cell tbl__cell--strong">' + c.cod + '</td><td class="tbl__cell" title="' + esc(c.nom) + '">' + esc(c.nom) + '</td>' +
        '<td class="tbl__cell"><span class="' + App.cx('chip chip--estado', c.cond === 'REPITENTE' ? 'chip--warning' : 'chip--neutral') + '">' + c.cond + '</span></td>' +
        '<td class="tbl__cell pma-td-hor" title="' + esc(c.hor) + '">' + esc(c.hor) + '</td></tr>'
      ).join('') +
      '</tbody></table></div>' + (lista.length ? '' : '<div class="empty-state empty-state--sm">Ningún curso coincide con los filtros.</div>') + '</div>' +
      '<p class="pin-note">' + v.marcados.length + ' de ' + v.cursos.length + ' cursos seleccionados' + (v.edit ? ' · Modo edición: marca o desmarca los cursos que llevará el alumno.' : '') + '</p>'
    );
  }

  function pagante(v) {
    if (!v.a) return vacio('Busca al alumno para ver los datos del pagante y la tarifa.');
    const a = v.a;
    const dato = (l, val) => '<div class="pin-dato"><span class="pin-dato__l">' + esc(l) + '</span><span class="pin-dato__v">' + esc(val) + '</span></div>';
    return (
      '<div class="pin-pag">' +
      '<div class="pin-box"><span class="pin-box__t">Pagante individual</span>' +
      '<span class="pma-pagante">' + esc(a.cod + ' — ' + a.nom) + '</span>' +
      '<div class="pin-tar"><span>Tarifa (por cuota)</span><span>' + soles(TARIFA) + '</span></div>' +
      (v.beca[2] ? '<div class="pin-tar"><span>' + esc(v.beca[1]) + '</span><span>- ' + v.beca[2] + ' %</span></div>' : '') +
      '<div class="pin-tar pin-tar--total"><span>Total del ciclo</span><strong>' + soles(v.total) + '</strong></div></div>' +
      '<div class="pin-box"><span class="pin-box__t">Datos de facturación</span><div class="pin-datos">' +
      dato('Comprobante', 'BOL — Boleta') + dato('Tipo de documento', 'DNI') + dato('Nro. de documento', a.dni) +
      dato('Dirección', a.dir) + dato('Distrito', a.dist) + dato('Teléfono', a.tel) +
      '</div></div></div>'
    );
  }

  function detalle(s, v) {
    const t = [['cursos', 'Cursos Preinscritos', v.a ? v.marcados.length : null], ['pagante', 'Pagante', null]];
    const btn = (label, icono, action, enabled, cls) =>
      '<button type="button" class="' + App.cx('btn btn--medium', cls || 'btn--secondary') + '" ' + (enabled ? 'data-click="' + action + '"' : 'disabled aria-disabled="true"') + '>' + icono + esc(label) + '</button>';
    const vivo = v.a && !v.anulado;
    const estado = !v.a ? 'Busca un alumno para empezar'
      : v.anulado ? 'Pre-matrícula anulada'
      : v.edit ? 'Editando · graba para generar la orden de pago'
      : v.orden ? 'Orden de pago ' + v.orden + (v.pagado ? ' · pagada' : ' · pendiente de pago')
      : '';
    return (
      '<section class="module-card pin-card pin-card--main" aria-label="Detalle de la pre-matrícula">' +
      '<div class="pin-tabsbar"><div class="tabs pin-tabs" role="tablist" aria-label="Detalle de la pre-matrícula">' +
      t.map(([id, label, n]) =>
        '<button type="button" role="tab" id="pma-tab-' + id + '" aria-controls="pma-panel" aria-selected="' + (v.tab === id) + '" class="' + App.cx('tabs__tab', v.tab === id && 'is-on') + '" data-click="pma.tab:' + id + '">' +
        esc(label) + (n != null ? '<span class="tabs__count">(' + n + ')</span>' : '') + '</button>').join('') + '</div></div>' +
      '<div id="pma-panel" role="tabpanel" aria-labelledby="pma-tab-' + v.tab + '">' + (v.tab === 'pagante' ? pagante(v) : cursos(s, v)) + '</div>' +
      '<div class="pma-foot"><div class="pma-foot__actions">' +
      btn('Deshacer', ICO.undo, 'pma.deshacer', true) +
      btn('Editar', App.icon('edit', 16), 'pma.editar', vivo && !v.edit) +
      btn('Grabar', App.icon('check', 16), 'pma.grabar', v.edit && v.marcados.length > 0, 'btn--primary') +
      btn('Anular', App.icon('ban', 16), 'pma.anular', vivo && !v.edit) +
      btn('Ver detalles de Cuotas', App.icon('calendar', 16), 'pma.abrir:cuotas', !!v.a) +
      btn('Cambiar Promoción Beca', App.icon('gradCap', 16), 'pma.abrir:beca', vivo) +
      btn('Vincular', ICO.link, 'pma.abrir:vinc', !!v.a) +
      '</div>' +
      (estado || v.ticket ? '<span class="pma-foot__info">' + esc(estado) + (v.ticket ? '<span class="chip chip--estado chip--info">Ticket ' + esc(v.ticket) + '</span>' : '') + '</span>' : '') +
      '</div></section>'
    );
  }

  /* ------------------------- Ventanas ------------------------- */
  const modal = (key, titulo, sub, cuerpo, cls) =>
    '<div class="backdrop" data-key="pma-' + key + '" data-keydown="pma.modalKey"><div class="' + App.cx('modal modal--plain pin-modal', cls) + '" role="dialog" aria-modal="true" aria-labelledby="pma-' + key + '-t">' +
    '<div class="modal__head"><div class="pin-modal__titles"><span id="pma-' + key + '-t" class="modal__title">' + esc(titulo) + '</span><span class="modal__sub">' + sub + '</span></div>' +
    '<button type="button" class="close-btn close-btn--small" title="Cerrar" aria-label="Cerrar" data-click="pma.cerrar">' + App.icon('close', 18) + '</button></div>' +
    cuerpo + '</div></div>';
  const fila = (key, action, celdas, on) =>
    '<tr class="' + App.cx('tbl__row tbl__row--hover tbl__row--click', on && 'is-on') + '" tabindex="0" data-key="' + key + '" data-click="' + action + '" data-keydown="pma.filaKey" data-act="' + action + '">' + celdas + '</tr>';
  const pie = (cancelar, primario) =>
    '<div class="pma-mfoot"><button type="button" class="btn btn--medium btn--secondary" data-click="pma.cerrar">' + esc(cancelar) + '</button>' + (primario || '') + '</div>';

  function modalAlumno(s, v) {
    const q = norm(s.pmaQ);
    const lista = q ? ALUMNOS.filter((x) => norm(x.cod + ' ' + x.nom + ' ' + x.nro + ' ' + x.dni).includes(q)) : ALUMNOS;
    return modal('alu', 'Buscar alumno', 'Alumnos con pre-matrícula en el periodo 2019-I.',
      '<div class="pin-modal__search"><div class="search"><span class="search__icon">' + App.icon('search', 17, { stroke: 'var(--color-gray-500)' }) + '</span>' +
      '<input id="pma-q" class="search__input" type="text" autocomplete="off" value="' + esc(s.pmaQ || '') + '" placeholder="Código, apellidos y nombres, matrícula o DNI" aria-label="Buscar alumno" data-input="pma.q"></div></div>' +
      '<div class="pin-modal__body"><div class="tbl-scroll"><table class="tbl tbl--compact pin-mtbl"><thead><tr class="tbl__head"><th class="pin-mth-1">CÓDIGO</th><th>APELLIDOS Y NOMBRES</th><th class="pma-mth-n">MATRÍCULA</th><th class="pma-mth-c">CONDICIÓN</th></tr></thead><tbody>' +
      lista.map((x) => fila('pma-a-' + x.cod, 'pma.elegir:' + x.cod,
        '<td class="tbl__cell tbl__cell--strong pin-mtd-1">' + x.cod + '</td><td class="tbl__cell">' + esc(x.nom) + '</td><td class="tbl__cell tbl__cell--num">' + x.nro + '</td><td class="tbl__cell">' + x.cond + '</td>',
        v.a && v.a.cod === x.cod)).join('') +
      '</tbody></table></div>' + (lista.length ? '' : '<div class="empty-state empty-state--sm">No se encontraron alumnos.</div>') + '</div>', 'pin-modal--wide');
  }

  function modalSeccion(v) {
    return modal('sec', 'Cambiar sección', 'Promoción: <strong>' + esc(PROMO) + '</strong>',
      '<div class="pin-modal__body"><div class="tbl-scroll"><table class="tbl tbl--compact pin-mtbl"><thead><tr class="tbl__head"><th class="pin-mth-1">SECCIÓN</th><th class="pin-mth-a">AULA</th><th>HORARIO</th><th class="pin-mth-v">VACANTES</th></tr></thead><tbody>' +
      SECCIONES.map((x) => fila('pma-s-' + x[0], 'pma.sec:' + x[0],
        '<td class="tbl__cell tbl__cell--strong pin-mtd-1">' + x[0] + '</td><td class="tbl__cell">' + x[1] + '</td><td class="tbl__cell">' + x[2] + '</td><td class="tbl__cell tbl__cell--num pin-td-r">' + x[5] + '</td>',
        v.sec[0] === x[0])).join('') +
      '</tbody></table></div></div>', 'pin-modal--wide');
  }

  function modalCuotas(v) {
    const pendiente = !v.pagado && !v.anulado && !v.edit && v.cronograma.length;
    const filas = v.cronograma.map((c) =>
      '<tr class="tbl__row" data-key="pma-q-' + c.nro + '"><td class="tbl__cell tbl__cell--strong pin-mtd-1">Cuota ' + c.nro + '</td><td class="tbl__cell">' + (v.forma === 'CONTADO' ? 'PAGO AL CONTADO' : 'PENSIÓN ' + c.nro + ' / ' + v.n) + '</td>' +
      '<td class="tbl__cell tbl__cell--num">' + c.vence + '</td><td class="tbl__cell tbl__cell--num pin-td-r">' + soles(c.monto) + '</td>' +
      '<td class="tbl__cell"><span class="chip chip--estado ' + (c.pagada ? 'chip--ok">PAGADA' : 'chip--warning">PENDIENTE') + '</span></td></tr>').join('');
    return modal('cuotas', 'Detalle de cuotas', esc(v.a.cod + ' — ' + v.a.nom) + (v.orden ? ' · Orden de pago <strong>' + esc(v.orden) + '</strong>' : ''),
      '<div class="pin-modal__body">' +
      (v.cronograma.length
        ? '<div class="tbl-scroll"><table class="tbl tbl--compact pin-mtbl"><thead><tr class="tbl__head"><th class="pin-mth-1">CUOTA</th><th>CONCEPTO</th><th class="pin-mth-f">VENCIMIENTO</th><th class="pin-mth-v">MONTO</th><th class="pma-mth-e">ESTADO</th></tr></thead><tbody>' + filas +
          '</tbody></table></div><p class="pin-note pma-total">Total: <strong>' + soles(v.total) + '</strong>' + (v.beca[2] ? ' · ' + esc(v.beca[1]) + ' (' + v.beca[2] + ' %)' : '') + '</p>'
        : '<div class="empty-state empty-state--sm">Elige el número de cuotas para generar el cronograma.</div>') +
      '</div>' +
      pie('Cerrar', pendiente ? '<button type="button" class="btn btn--medium btn--primary" data-click="pma.pagar">' + App.icon('check', 16) + 'Registrar pago de la cuota 1</button>' : ''));
  }

  function modalBeca(s, v) {
    const elegida = s.pmaBecaSel != null ? s.pmaBecaSel : v.beca[0];
    return modal('beca', 'Cambiar promoción beca', 'Promoción: <strong>' + esc(PROMO) + '</strong>',
      '<div class="pma-becas" role="radiogroup" aria-label="Beca">' +
      BECAS.map((b) =>
        '<button type="button" role="radio" aria-checked="' + (elegida === b[0]) + '" class="' + App.cx('pin-desc', elegida === b[0] && 'is-on') + '" data-click="pma.becaSel:' + (b[0] || 'ninguna') + '">' +
        App.ui.radio(elegida === b[0]) + '<span class="pin-desc__txt"><strong>' + esc(b[1]) + '</strong><span>Cuota: ' + soles(TARIFA * (1 - b[2] / 100)) + '</span></span>' +
        '<span class="pin-desc__pct">' + b[2] + ' %</span></button>').join('') + '</div>' +
      '<p class="pin-note">Al aplicar la beca la ficha pasa a edición; graba para regenerar la orden de pago.</p>' +
      pie('Cancelar', '<button type="button" class="btn btn--medium btn--primary" data-click="pma.becaOk">Aplicar</button>'));
  }

  function modalVincular(s, v) {
    return modal('vinc', 'Vincular a ticket', 'Relaciona esta pre-matrícula con el ticket de atención del alumno.',
      '<div class="pma-vinc"><label class="field">Nro. de ticket<input id="pma-tk" class="input" type="text" autocomplete="off" placeholder="Ej. TK-2019-00451" value="' + esc(s.pmaTk != null ? s.pmaTk : v.ticket) + '" data-input="pma.tk"></label>' +
      '<label class="field">Observación<textarea id="pma-tkobs" class="input pma-textarea" rows="3" placeholder="Motivo del ajuste (opcional)" data-input="pma.tkObs">' + esc(s.pmaTkObs || '') + '</textarea></label></div>' +
      pie('Cancelar', '<button type="button" class="btn btn--medium btn--primary" data-click="pma.vincular">' + ICO.link + 'Vincular</button>'));
  }

  function confirmacion(s, v) {
    if (s.pmaConfirm === 'anular') {
      return App.ui.dialogo({
        key: 'pma-anular', tipo: 'marca', icon: 'question', titulo: '¿Desea anular la pre-matrícula?',
        desc: '<strong>' + esc(v.a.nom) + '</strong> · Matrícula ' + esc(v.a.nro), nota: 'Se liberará la vacante y la orden de pago quedará sin efecto.',
        no: ['No', 'pma.no'], si: ['Sí', 'pma.anularOk'],
      });
    }
    const row = (l, val) => '<div class="confirm__row"><dt>' + esc(l) + '</dt><dd>' + esc(val) + '</dd></div>';
    const extras = [v.conv && 'Convenio ' + v.emp[1], v.socio && 'Socio', v.desc && DESCUENTO, v.beca[2] && v.beca[1]].filter(Boolean);
    return App.ui.dialogo({
      key: 'pma-confirm', tipo: 'marca', icon: 'question', ancho: true,
      titulo: '¿Desea grabar los cambios?', desc: '<strong>' + esc(v.a.nom) + '</strong>', nota: 'Se generará la orden de pago con estas condiciones.',
      extra: '<dl class="confirm__summary">' +
        row('Alumno', v.a.cod + ' — Matrícula ' + v.a.nro) + row('Sección', '[' + v.sec[0] + '] ' + v.sec[1] + ' · ' + v.sec[2]) +
        row('Cursos', v.marcados.length + ' de ' + v.cursos.length) + row('Servicio', v.serv) +
        row('Forma de pago', v.forma + (v.forma === 'CUOTAS' ? ' · ' + (v.cuotas ? v.cuotas + ' cuotas' : 'sin cuotas') : '')) +
        row('Total', soles(v.total)) + row('Beneficios', extras.length ? extras.join(', ') : 'Ninguno') + '</dl>',
      no: ['No', 'pma.no'], si: ['Sí', 'pma.si'],
    });
  }

  function aviso(s) {
    return (
      '<div class="backdrop" data-key="pma-aviso" data-keydown="pma.avisoKey"><div class="confirm confirm--marca pin-dlg" role="alertdialog" aria-modal="true" aria-labelledby="pma-aviso-t" aria-describedby="pma-aviso-d">' +
      '<span class="confirm__icon">' + App.icon('info', 28) + '</span>' +
      '<span id="pma-aviso-t" class="confirm__title pin-dlg__msg">' + esc(s.pmaAviso.t) + '</span>' +
      (s.pmaAviso.d ? '<span id="pma-aviso-d" class="confirm__desc">' + s.pmaAviso.d + '</span>' : '') +
      '<div class="confirm__actions pin-dlg__actions"><button type="button" id="pma-aviso-ok" class="btn btn--medium btn--primary" data-click="pma.aceptar">Aceptar</button></div>' +
      '</div></div>'
    );
  }

  function ventanas(s, v) {
    if (s.pmaAviso) return aviso(s);
    if (s.pmaConfirm && v.a) return confirmacion(s, v);
    if (s.pmaModal === 'alu') return modalAlumno(s, v);
    if (!v.a) return '';
    if (s.pmaModal === 'sec' && v.edit) return modalSeccion(v);
    if (s.pmaModal === 'cuotas') return modalCuotas(v);
    if (s.pmaModal === 'beca') return modalBeca(s, v);
    if (s.pmaModal === 'vinc') return modalVincular(s, v);
    return '';
  }

  function render(s) {
    const v = vm(s);
    return (
      '<div data-key="pre-mat-mejorada">' +
      App.ui.crumbs(['Inicio', 'Matrícula'], 'Pre Matrícula') +
      App.ui.pageHead('Pre Matrícula', 'Busca al alumno para consultar, ajustar cursos o secciones de su pre-matrícula y verificar el estado de su pago.') +
      datos(v) + detalle(s, v) +
      (s.pmaFOpen ? '<div class="chm-scrim" data-click="pma.fClose"></div>' : '') +
      ventanas(s, v) +
      '</div>'
    );
  }

  /* ------------------------- Acciones ------------------------- */
  const enfocar = (sel) => window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
    const el = document.querySelector(sel);
    if (el) el.focus({ preventScroll: true });
  }));
  const snapshot = (s) => EDITABLES.reduce((o, k) => Object.assign(o, { [k]: s[k] }), {});
  const cerrar = () => store().set({ pmaModal: null, pmaBecaSel: null, pmaTk: null, pmaTkObs: '' });
  /** Entra en edición guardando cómo estaba la ficha, para que Deshacer pueda volver. */
  const editar = (extra) => {
    const s = store().get();
    store().set(Object.assign({ pmaEdit: true, pmaSnap: s.pmaEdit ? s.pmaSnap : snapshot(s) }, extra));
  };

  App.actions.register({
    'pma.set': (ctx) => store().set({ [ctx.arg]: ctx.value }),
    'pma.tog': (ctx) => store().set({ [ctx.arg]: !store().get()[ctx.arg] }),
    'pma.conv': () => { const on = !store().get().pmaConv; store().set(on ? { pmaConv: true } : { pmaConv: false, pmaEmp: '' }); },
    'pma.tab': (ctx) => store().set({ pmaTab: ctx.arg, pmaFOpen: null }),
    'pma.abrir': (ctx) => {
      store().set({ pmaModal: ctx.arg, pmaQ: '', pmaFOpen: null });
      enfocar(ctx.arg === 'alu' ? '#pma-q' : ctx.arg === 'vinc' ? '#pma-tk' : '.pin-modal .tbl__row, .pin-modal .pin-desc');
    },
    'pma.cerrar': cerrar,
    'pma.modalKey': (ctx) => { if (ctx.ev.key === 'Escape') cerrar(); },
    'pma.filaKey': (ctx) => {
      if (ctx.ev.key === 'Enter' || ctx.ev.key === ' ') { ctx.ev.preventDefault(); App.actions.run(ctx.data.act); }
    },
    'pma.q': (ctx) => store().set({ pmaQ: ctx.value }),
    // Cargar al alumno: ficha en modo consulta, con sus condiciones grabadas.
    'pma.elegir': (ctx) => {
      const a = alumno(ctx.arg);
      store().set({
        pmaAlu: a.cod, pmaModal: null, pmaTab: 'cursos', pmaEdit: false, pmaSnap: null, pmaSec: SECCIONES[0][0], pmaOff: {},
        pmaServ: 'PRODUCTO', pmaForma: 'CUOTAS', pmaCuotas: a.cuotas, pmaConv: false, pmaEmp: '', pmaSocio: false, pmaDesc: false,
        pmaBeca: '', pmaPagado: a.pagado, pmaAnulado: false, pmaOrden: a.pagado ? 'OP-' + a.nro + '-01' : '', pmaTicket: '', pmaFlt: {}, pmaFOpen: null,
      });
    },
    'pma.editar': () => { editar({}); App.feedback.show('info', 'Modo edición: ajusta cursos, sección o cuotas y pulsa Grabar.'); },
    'pma.deshacer': () => {
      const s = store().get();
      if (!s.pmaEdit) { App.feedback.show('info', 'No hay cambios por deshacer.'); return; }
      store().set(Object.assign({}, s.pmaSnap, { pmaEdit: false, pmaSnap: null, pmaModal: null }));
      App.feedback.show('info', 'Se descartaron los cambios.');
    },
    'pma.sec': (ctx) => store().set({ pmaSec: ctx.arg, pmaModal: null }),
    'pma.curso': (ctx) => {
      const off = Object.assign({}, store().get().pmaOff);
      off[ctx.arg] = !off[ctx.arg];
      store().set({ pmaOff: off });
    },
    'pma.todos': () => {
      const v = vm(store().get());
      const off = {};
      if (v.marcados.length === v.cursos.length) v.cursos.forEach((c) => { off[c.cod] = true; });
      store().set({ pmaOff: off });
    },
    // Filtros de cabecera
    'pma.fOpen': (ctx) => {
      const abierto = store().get().pmaFOpen === ctx.arg;
      store().set({ pmaFOpen: abierto ? null : ctx.arg });
      if (!abierto && ctx.arg !== 'sel') enfocar('#pma-f-' + ctx.arg);
    },
    'pma.fClose': () => store().set({ pmaFOpen: null }),
    'pma.fText': (ctx) => store().set({ pmaFlt: Object.assign({}, store().get().pmaFlt, { [ctx.arg]: ctx.value }) }),
    'pma.fClear': (ctx) => store().set({ pmaFlt: Object.assign({}, store().get().pmaFlt, { [ctx.arg]: '' }), pmaFOpen: null }),
    'pma.fSel': (ctx) => {
      const [col, val] = String(ctx.arg).split('|');
      store().set({ pmaFlt: Object.assign({}, store().get().pmaFlt, { [col]: val }), pmaFOpen: null });
    },
    'pma.fKey': (ctx) => { if (ctx.ev.key === 'Enter' || ctx.ev.key === 'Escape') store().set({ pmaFOpen: null }); },
    // Grabar → confirmación → genera la orden de pago (queda pendiente hasta registrar el pago).
    'pma.grabar': () => {
      const v = vm(store().get());
      if (!v.edit || !v.marcados.length) return;
      if (v.forma === 'CUOTAS' && !v.cuotas) { App.feedback.show('error', 'Elige el número de cuotas antes de grabar.'); return; }
      store().set({ pmaConfirm: 'grabar' });
    },
    'pma.no': () => store().set({ pmaConfirm: null }),
    'pma.si': () => {
      const s = store().get();
      const a = alumno(s.pmaAlu);
      const seq = (s.pmaSeq || 0) + 1;
      const orden = 'OP-' + a.nro + '-' + String(seq + 1).padStart(2, '0');
      store().set({
        pmaConfirm: null, pmaEdit: false, pmaSnap: null, pmaSeq: seq, pmaOrden: orden,
        pmaAviso: { t: 'El registro ha sido grabado satisfactoriamente.', d: 'Se generó la orden de pago <strong>' + esc(orden) + '</strong>.' + (s.pmaPagado ? '' : ' «Matriculado» cambiará a SI cuando se registre el pago.') },
      });
      enfocar('#pma-aviso-ok');
    },
    'pma.anular': () => store().set({ pmaConfirm: 'anular' }),
    'pma.anularOk': () => {
      store().set({ pmaConfirm: null, pmaAnulado: true, pmaEdit: false, pmaAviso: { t: 'La pre-matrícula ha sido anulada.', d: '' } });
      enfocar('#pma-aviso-ok');
    },
    'pma.aceptar': () => store().set({ pmaAviso: null }),
    'pma.avisoKey': (ctx) => { if (ctx.ev.key === 'Escape') store().set({ pmaAviso: null }); },
    // Simula el pago de la primera cuota (caja): Primera Cuota → PAGADO y Matriculado → SI.
    'pma.pagar': () => {
      const s = store().get();
      const a = alumno(s.pmaAlu);
      store().set({ pmaPagado: true, pmaOrden: s.pmaOrden || 'OP-' + a.nro + '-01', pmaModal: null });
      App.feedback.show('success', 'Pago registrado · ' + a.nom + ' ya figura como matriculado.');
    },
    'pma.becaSel': (ctx) => store().set({ pmaBecaSel: ctx.arg === 'ninguna' ? '' : ctx.arg }),
    'pma.becaOk': () => {
      const s = store().get();
      const sel = s.pmaBecaSel != null ? s.pmaBecaSel : s.pmaBeca || '';
      if (sel === (s.pmaBeca || '')) { cerrar(); return; }
      editar({ pmaBeca: sel });
      cerrar();
      App.feedback.show('info', 'Beca aplicada. Graba para regenerar la orden de pago.');
    },
    'pma.tk': (ctx) => store().set({ pmaTk: ctx.value }),
    'pma.tkObs': (ctx) => store().set({ pmaTkObs: ctx.value }),
    'pma.vincular': () => {
      const tk = String(store().get().pmaTk || '').trim().toUpperCase();
      if (!tk) { App.feedback.show('error', 'Ingresa el número de ticket.'); enfocar('#pma-tk'); return; }
      store().set({ pmaTicket: tk });
      cerrar();
      App.feedback.show('success', 'Pre-matrícula vinculada al ticket ' + tk + '.');
    },
  });

  App.preMatMejorada = { render };
})();
