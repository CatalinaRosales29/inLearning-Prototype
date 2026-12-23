/**
 * Matrícula › Registro de permisos de matrícula · Vista mejorada.
 * Mismos campos y flujo del sistema actual: Nuevo → datos del solicitante y académicos → «+ Agregar permiso»
 * (modal «Autorización de Alumno/Empresa») → Grabar (confirmación) → lectura con auditoría actualizada.
 * Reutiliza los estilos de formulario pin-* (pre-inscripcion-mejorada.css). En Angular: PermisosMejoradaComponent.
 * Estado: rpmRegs, rpmCur (id del registro cargado), rpmEdit, rpmNew, rpmForm {...}, rpmModal ('sol'|'per'|'num'|'perm'),
 *         rpmQ, rpmPermSel, rpmConfirm ('grabar'|'eliminar'|'fila'), rpmFila.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const store = () => App.ctx.store;
  const norm = (t) => App.format.norm(String(t || '').trim());

  const SEDES = ['LIMA - PUEBLO LIBRE', 'LIMA - SAN ISIDRO', 'LIMA - INDEPENDENCIA', 'AREQUIPA - CERCADO'];
  const DIVISIONES = { 'CARRERA PROFESIONAL': ['CARRERAS PROFESIONALES', 'CARRERAS TÉCNICAS'], 'CURSOS Y PROGRAMAS': ['PROGRAMAS DE ESPECIALIZACIÓN', 'CURSOS LIBRES'] };
  const PERIODOS = ['2019-I', '2019-II', '2020-IC', '2020-II'];
  const ALUMNOS = [
    { code: '839218', name: 'JAVIER ALHUAY GIANMARCO ALBERTO' }, { code: '839304', name: 'PINEDA CASTAÑEDA LIAM' },
    { code: '838771', name: 'HUAMÁN SOTO RENATO ALONSO' }, { code: '840112', name: 'LÓPEZ VARGAS CAMILA ANDREA' },
  ];
  const EMPRESAS = [
    { code: '20512345671', name: 'INVERSIONES ANDINAS S.A.C.' }, { code: '20601234889', name: 'TEXTIL DEL SUR S.A.' },
    { code: '20487654320', name: 'GRUPO LOGÍSTICO PACÍFICO S.A.C.' },
  ];
  const CATALOGO = [
    { code: '1036', name: 'PERMISO PARA MATRICULAR CON DOCUMENTOS PENDIENTES' }, { code: '1037', name: 'PERMISO PARA MATRICULAR CON DEUDA PENDIENTE' },
    { code: '1038', name: 'PERMISO POR EXCESO DE CRÉDITOS' }, { code: '1039', name: 'PERMISO POR CRUCE DE HORARIOS' },
  ];
  const USUARIO = 'MOTA LUERA JIMY';
  const hoy = () => { const d = new Date(); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear(); };
  const SEED = [
    { id: 1, num: 'PM-001180', sede: SEDES[0], fecha: '28/02/2019', tipo: 'Alumno', sol: '839218', division: 'CARRERA PROFESIONAL', programa: 'CARRERAS PROFESIONALES', periodo: '2019-I', obs: '',
      perms: [{ code: '1036', name: CATALOGO[0].name, user: 'GUILLEN COTRINA GIANCARLO DE JESUS (04/04/2019)' }], creado: USUARIO + ' (28/02/2019)', actualizado: USUARIO + ' (28/02/2019)' },
    { id: 2, num: 'PM-001181', sede: SEDES[0], fecha: '12/03/2019', tipo: 'Empresa', sol: '20512345671', division: 'CURSOS Y PROGRAMAS', programa: 'CURSOS LIBRES', periodo: '2019-I', obs: 'Convenio corporativo.',
      perms: [{ code: '1037', name: CATALOGO[1].name, user: USUARIO + ' (12/03/2019)' }], creado: USUARIO + ' (12/03/2019)', actualizado: USUARIO + ' (12/03/2019)' },
  ];
  const BLANK = () => ({ num: '', sede: SEDES[0], fecha: hoy(), tipo: 'Alumno', sol: '', division: '', programa: '', periodo: '', obs: '', perms: [] });

  const solic = (tipo, code) => (tipo === 'Empresa' ? EMPRESAS : ALUMNOS).find((x) => x.code === code) || null;
  const svg = (d) => '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  const ICO = { undo: svg('<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>') };

  function vm(s) {
    const regs = s.rpmRegs || SEED;
    const reg = regs.find((r) => r.id === s.rpmCur) || null;
    const f = s.rpmForm || (reg ? Object.assign({}, reg) : BLANK());
    const edit = !!s.rpmEdit;
    const sol = solic(f.tipo, f.sol);
    return { regs, reg, f, edit, sol, nuevo: !!s.rpmNew, programas: DIVISIONES[f.division] || [] };
  }

  /* ------------------------- Formulario ------------------------- */
  const input = (id, valor, label, ph) => '<input id="' + id + '" class="input pin-ro" type="text" value="' + esc(valor || '') + '" placeholder="' + esc(ph || '') + '" disabled title="' + esc(valor || '') + '" aria-label="' + esc(label) + '">';
  const lupa = (action, on, label) =>
    '<button type="button" class="btn btn--medium btn--secondary pin-dots" aria-label="' + esc(label) + '" title="' + esc(label) + '"' + (on ? ' data-click="' + action + '"' : ' disabled') + '>' + App.icon('search', 16) + '</button>';
  const campo = (id, label, valor, boton, ph) =>
    '<div class="field pin-f"><label for="' + id + '">' + esc(label) + '</label>' + (boton ? '<div class="pin-with">' + input(id, valor, label, ph) + boton + '</div>' : input(id, valor, label, ph)) + '</div>';
  const sel = (id, label, valor, opciones, action, off) =>
    '<label class="field pin-f">' + esc(label) + App.PSelect.render({ id: id, value: valor, options: [{ value: '', label: 'Selecciona…' }].concat(opciones.map((x) => ({ value: x, label: x }))), height: 44, onChange: action, disabled: !!off }) + '</label>';

  function datos(v) {
    const f = v.f, e = v.edit, emp = f.tipo === 'Empresa';
    const tipo = ['Alumno', 'Empresa'].map((t) =>
      '<button type="button" class="' + App.cx('segmented__btn', f.tipo === t && 'is-on') + '" aria-pressed="' + (f.tipo === t) + '"' + (e ? ' data-click="rpm.tipo:' + t + '"' : ' disabled') + '>' + t + '</button>').join('');
    return (
      '<section class="module-card pin-card" aria-label="Datos generales y del solicitante"><div class="pin-form">' +
      '<div class="pin-row rpm-r3">' +
      campo('rpm-num', 'Número', f.num, lupa('rpm.abrir:num', !e, 'Buscar registros previos'), 'Se genera al grabar') +
      sel('rpm-sede', 'Sede', f.sede, SEDES, 'rpm.set:sede', !e) +
      campo('rpm-fecha', 'Fecha registrado', f.fecha) +
      '</div>' +
      '<div class="field pin-f"><span class="rpm-lbl" id="rpm-tipo-l">Tipo de solicitante</span><div class="segmented rpm-seg" role="group" aria-labelledby="rpm-tipo-l">' + tipo + '</div></div>' +
      '<div class="pin-row rpm-r2">' +
      campo('rpm-cod', emp ? 'RUC empresa' : 'Cód. Alumno', f.sol, lupa('rpm.abrir:sol', e, emp ? 'Buscar empresa' : 'Buscar alumno'), emp ? 'Busca la empresa' : 'Busca al alumno') +
      campo('rpm-nom', emp ? 'Razón social' : 'Apellidos y nombres', v.sol ? v.sol.name : '', '', 'Se completa al elegir el código') +
      '</div>' +
      '<div class="pin-row rpm-r3">' +
      sel('rpm-div', 'División', f.division, Object.keys(DIVISIONES), 'rpm.division', !e) +
      sel('rpm-prog', 'Programa', f.programa, v.programas, 'rpm.set:programa', !e || !f.division) +
      campo('rpm-per', 'Periodo', f.periodo, lupa('rpm.abrir:per', e, 'Buscar periodo'), 'Elige el periodo') +
      '</div>' +
      '<label class="field pin-f">Observación<textarea id="rpm-obs" class="input rpm-obs" rows="3" placeholder="Notas adicionales (opcional)"' + (e ? '' : ' disabled') + ' data-input="rpm.obs">' + esc(f.obs) + '</textarea></label>' +
      '</div></section>'
    );
  }

  function tabla(v) {
    const f = v.f, e = v.edit;
    const filas = f.perms.map((p, i) =>
      '<tr class="tbl__row" data-key="rpm-p-' + p.code + '"><td class="tbl__cell tbl__cell--strong rpm-c-cod">' + esc(p.code) + '</td><td class="tbl__cell" title="' + esc(p.name) + '">' + esc(p.name) + '</td>' +
      '<td class="tbl__cell" title="' + esc(p.user) + '">' + esc(p.user) + '</td>' +
      '<td class="tbl__cell rpm-c-act"><button type="button" class="btn btn--small btn--tertiary rpm-del" aria-label="Eliminar permiso ' + esc(p.code) + '" title="Eliminar permiso"' + (e ? ' data-click="rpm.fila:' + i + '"' : ' disabled') + '>' + App.icon('trash', 16) + '</button></td></tr>').join('');
    return (
      '<section class="module-card pin-card pin-card--main" aria-label="Permisos asignados">' +
      '<div class="rpm-head"><h2 class="rpm-title">Permisos <span class="rpm-count">(' + f.perms.length + ')</span></h2>' +
      '<button type="button" class="btn btn--medium btn--secondary"' + (e && v.sol ? ' data-click="rpm.abrir:perm"' : ' disabled') + '>' + App.icon('plus', 16) + 'Agregar permiso</button></div>' +
      '<div class="tbl-scroll"><table class="tbl tbl--compact rpm-tbl"><thead><tr class="tbl__head"><th class="rpm-c-cod">CÓDIGO</th><th>NOMBRE</th><th>USUARIO CREACIÓN</th><th class="rpm-c-act"><span class="sr-only">Acciones</span></th></tr></thead><tbody>' + filas + '</tbody></table></div>' +
      (f.perms.length ? '' : '<div class="pin-empty">' + App.icon('book', 22) + '<span>' + (e ? (v.sol ? 'Aún no hay permisos. Usa «Agregar permiso».' : 'Elige primero al solicitante para agregar permisos.') : 'Sin permisos asignados.') + '</span></div>') +
      '</section>'
    );
  }

  function pie(v) {
    const r = v.reg;
    const btn = (label, ico, action, on, cls) => '<button type="button" class="' + App.cx('btn btn--medium', cls || 'btn--secondary') + '" ' + (on ? 'data-click="' + action + '"' : 'disabled aria-disabled="true"') + '>' + ico + esc(label) + '</button>';
    const aud = (l, val) => '<span class="rpm-aud__i"><span class="rpm-aud__l">' + l + '</span> ' + esc(val || '—') + '</span>';
    return (
      '<div class="rpm-foot"><div class="rpm-aud">' + aud('Creado por:', r ? r.creado : v.edit ? USUARIO + ' (' + hoy() + ')' : '') + aud('Actualizado por:', r ? r.actualizado : '') + '</div>' +
      '<div class="rpm-actions"><div class="rpm-actions__main">' +
      btn('Nuevo', App.icon('plus', 16), 'rpm.nuevo', !v.edit) +
      btn('Editar', App.icon('edit', 16), 'rpm.editar', !!r && !v.edit) +
      btn('Deshacer', ICO.undo, 'rpm.deshacer', v.edit) +
      btn('Eliminar', App.icon('trash', 16), 'rpm.eliminar', !!r && !v.edit, 'btn--tertiary rpm-ko') +
      btn('Grabar', App.icon('check', 16), 'rpm.grabar', v.edit, 'btn--primary') +
      '</div>' + btn('Cerrar', App.icon('close', 16), 'rpm.cerrar', true, 'btn--tertiary') + '</div></div>'
    );
  }

  /* ------------------------- Ventanas ------------------------- */
  const modal = (key, titulo, sub, cuerpo, foot) =>
    '<div class="backdrop" data-key="rpm-' + key + '" data-keydown="rpm.modalKey"><div class="modal modal--plain pin-modal rpm-modal" role="dialog" aria-modal="true" aria-labelledby="rpm-' + key + '-t">' +
    '<div class="modal__head"><div class="pin-modal__titles"><span id="rpm-' + key + '-t" class="modal__title">' + esc(titulo) + '</span><span class="modal__sub">' + sub + '</span></div>' +
    '<button type="button" class="close-btn close-btn--small" title="Cerrar" aria-label="Cerrar" data-click="rpm.cerrarModal">' + App.icon('close', 18) + '</button></div>' + cuerpo +
    (foot ? '<div class="rpm-mfoot">' + foot + '</div>' : '') + '</div></div>';
  const fila = (action, celdas, on) =>
    '<tr class="' + App.cx('tbl__row tbl__row--hover tbl__row--click', on && 'is-on') + '" tabindex="0" data-key="' + action + '" data-click="' + action + '" data-keydown="rpm.filaKey" data-act="' + action + '">' + celdas + '</tr>';
  const buscador = (s, ph) =>
    '<div class="pin-modal__search"><div class="search"><span class="search__icon">' + App.icon('search', 17, { stroke: 'var(--color-gray-500)' }) + '</span>' +
    '<input id="rpm-q" class="search__input" type="text" autocomplete="off" value="' + esc(s.rpmQ || '') + '" placeholder="' + esc(ph) + '" aria-label="Buscar" data-input="rpm.q"></div></div>';
  const tablaModal = (cols, filas) =>
    '<div class="pin-modal__body"><div class="tbl-scroll"><table class="tbl tbl--compact pin-mtbl"><thead><tr class="tbl__head">' + cols.map((c) => '<th>' + c + '</th>').join('') + '</tr></thead><tbody>' + filas.join('') + '</tbody></table></div>' +
    (filas.length ? '' : '<div class="empty-state empty-state--sm">Sin resultados.</div>') + '</div>';

  function ventanas(s, v) {
    const q = norm(s.rpmQ), f = v.f;
    if (s.rpmConfirm === 'grabar')
      return App.ui.dialogo({ key: 'rpm-grabar', tipo: 'marca', icon: 'question', titulo: '¿Desea grabar el registro?', desc: '<strong>' + esc(v.sol ? v.sol.name : '') + '</strong>', nota: f.perms.length + ' permiso(s) quedarán asignados.', no: ['No', 'rpm.no'], si: ['Sí', 'rpm.si'] });
    if (s.rpmConfirm === 'eliminar')
      return App.ui.dialogo({ key: 'rpm-eliminar', tipo: 'error', icon: 'trash', titulo: '¿Desea eliminar el registro?', desc: '<strong>' + esc(v.reg ? v.reg.num : '') + '</strong>', nota: 'Esta acción no se puede deshacer.', no: ['No', 'rpm.no'], si: ['Eliminar', 'rpm.eliminarOk'] });
    if (s.rpmConfirm === 'fila') {
      const p = f.perms[s.rpmFila];
      return p ? App.ui.dialogo({ key: 'rpm-fila', tipo: 'error', icon: 'trash', titulo: '¿Quitar el permiso?', desc: '<strong>' + esc(p.name) + '</strong>', nota: 'Se quitará de la lista; graba para confirmar.', no: ['No', 'rpm.no'], si: ['Quitar', 'rpm.filaOk'] }) : '';
    }
    if (s.rpmModal === 'sol') {
      const emp = f.tipo === 'Empresa';
      const lista = (emp ? EMPRESAS : ALUMNOS).filter((x) => !q || norm(x.code + ' ' + x.name).includes(q));
      return modal('sol', emp ? 'Buscar empresa' : 'Buscar alumno', 'Elige un registro para completar el solicitante.',
        buscador(s, emp ? 'RUC o razón social' : 'Código o apellidos y nombres') + tablaModal([emp ? 'RUC' : 'CÓDIGO', emp ? 'RAZÓN SOCIAL' : 'APELLIDOS Y NOMBRES'],
          lista.map((x) => fila('rpm.elegirSol:' + x.code, '<td class="tbl__cell tbl__cell--strong">' + x.code + '</td><td class="tbl__cell">' + esc(x.name) + '</td>', f.sol === x.code))));
    }
    if (s.rpmModal === 'per')
      return modal('per', 'Buscar periodo', 'Periodo académico del permiso.', tablaModal(['PERIODO'], PERIODOS.map((p) => fila('rpm.elegirPer:' + p, '<td class="tbl__cell tbl__cell--strong">' + p + '</td>', f.periodo === p))));
    if (s.rpmModal === 'num') {
      const lista = v.regs.filter((r) => !q || norm(r.num + ' ' + (solic(r.tipo, r.sol) || {}).name).includes(q));
      return modal('num', 'Registros previos', 'Abre un registro de permisos existente.',
        buscador(s, 'Número o solicitante') + tablaModal(['NÚMERO', 'TIPO', 'SOLICITANTE', 'FECHA'],
          lista.map((r) => fila('rpm.cargar:' + r.id, '<td class="tbl__cell tbl__cell--strong">' + r.num + '</td><td class="tbl__cell">' + r.tipo + '</td><td class="tbl__cell">' + esc((solic(r.tipo, r.sol) || {}).name) + '</td><td class="tbl__cell">' + r.fecha + '</td>', v.reg && v.reg.id === r.id))));
    }
    if (s.rpmModal === 'perm') {
      const libres = CATALOGO.filter((c) => !f.perms.some((p) => p.code === c.code));
      const elegido = s.rpmPermSel || '';
      return modal('perm', 'Autorización de ' + f.tipo, 'Elige el permiso para <strong>' + esc(v.sol ? v.sol.name : '') + '</strong>.',
        '<div class="rpm-perm"><label class="field">Autorización ' + esc(f.tipo) +
        App.PSelect.render({ id: 'rpm-permsel', value: elegido, options: [{ value: '', label: 'Selecciona un permiso…' }].concat(libres.map((c) => ({ value: c.code, label: c.name }))), height: 44, onChange: 'rpm.set:rpmPermSel' }) + '</label></div>',
        '<button type="button" class="btn btn--medium btn--secondary" data-click="rpm.cerrarModal">Cancelar</button><button type="button" class="btn btn--medium btn--primary"' + (elegido ? ' data-click="rpm.addPerm"' : ' disabled') + '>Aceptar</button>');
    }
    return '';
  }

  function render(s) {
    const v = vm(s);
    return (
      '<div data-key="permisos-mejorada">' +
      App.ui.crumbs(['Inicio', 'Matrícula'], 'Registro de Permisos de Matrícula') +
      App.ui.pageHead('Registro de permisos de matrícula', 'Registra los permisos que habilitan a un alumno o empresa a matricularse fuera de las reglas habituales.') +
      datos(v) + tabla(v) + pie(v) + ventanas(s, v) + '</div>'
    );
  }

  /* ------------------------- Acciones ------------------------- */
  const form = () => vm(store().get()).f;
  const setForm = (patch, extra) => store().set(Object.assign({ rpmForm: Object.assign({}, form(), patch) }, extra));
  const enfocar = (sel) => window.requestAnimationFrame(() => window.requestAnimationFrame(() => { const el = document.querySelector(sel); if (el) el.focus({ preventScroll: true }); }));
  const cerrarModal = () => store().set({ rpmModal: null, rpmQ: '', rpmPermSel: '' });
  const limpiar = () => ({ rpmCur: null, rpmForm: null, rpmEdit: false, rpmNew: false });

  App.actions.register({
    'rpm.set': (ctx) => (ctx.arg === 'rpmPermSel' ? store().set({ rpmPermSel: ctx.value }) : setForm({ [ctx.arg]: ctx.value })),
    'rpm.division': (ctx) => setForm({ division: ctx.value, programa: '' }),
    'rpm.obs': (ctx) => setForm({ obs: ctx.value }),
    'rpm.tipo': (ctx) => { if (form().tipo !== ctx.arg) setForm({ tipo: ctx.arg, sol: '', perms: [] }); },
    'rpm.nuevo': () => {
      store().set({ rpmCur: null, rpmForm: BLANK(), rpmEdit: true, rpmNew: true });
      App.feedback.show('info', 'Nuevo registro: completa el solicitante y los datos académicos.');
    },
    'rpm.editar': () => { const f = vm(store().get()).f; store().set({ rpmEdit: true, rpmForm: JSON.parse(JSON.stringify(f)) }); },
    'rpm.deshacer': () => {
      if (store().get().rpmNew) store().set(limpiar()); else store().set({ rpmForm: null, rpmEdit: false });
      App.feedback.show('info', 'Se descartaron los cambios.');
    },
    'rpm.cerrar': () => store().set(Object.assign(limpiar(), { rpmModal: null, rpmConfirm: null })),
    'rpm.abrir': (ctx) => { store().set({ rpmModal: ctx.arg, rpmQ: '', rpmPermSel: '' }); enfocar(ctx.arg === 'perm' ? '.ps__btn' : '#rpm-q, .pin-modal .tbl__row'); },
    'rpm.cerrarModal': cerrarModal,
    'rpm.modalKey': (ctx) => { if (ctx.ev.key === 'Escape') cerrarModal(); },
    'rpm.filaKey': (ctx) => { if (ctx.ev.key === 'Enter' || ctx.ev.key === ' ') { ctx.ev.preventDefault(); App.actions.run(ctx.data.act); } },
    'rpm.q': (ctx) => store().set({ rpmQ: ctx.value }),
    'rpm.elegirSol': (ctx) => { setForm({ sol: ctx.arg, perms: [] }); cerrarModal(); },
    'rpm.elegirPer': (ctx) => { setForm({ periodo: ctx.arg }); cerrarModal(); },
    'rpm.cargar': (ctx) => { store().set(Object.assign(limpiar(), { rpmCur: Number(ctx.arg) })); cerrarModal(); },
    'rpm.addPerm': () => {
      const c = CATALOGO.find((x) => x.code === store().get().rpmPermSel);
      if (!c) return;
      setForm({ perms: form().perms.concat([{ code: c.code, name: c.name, user: USUARIO + ' (' + hoy() + ')' }]) });
      cerrarModal();
      App.feedback.show('success', 'Permiso agregado.');
    },
    'rpm.fila': (ctx) => store().set({ rpmConfirm: 'fila', rpmFila: Number(ctx.arg) }),
    'rpm.filaOk': () => setForm({ perms: form().perms.filter((_, i) => i !== store().get().rpmFila) }, { rpmConfirm: null }),
    'rpm.no': () => store().set({ rpmConfirm: null }),
    'rpm.grabar': () => {
      const f = form();
      if (!f.sol) return App.feedback.show('error', 'Elige ' + (f.tipo === 'Empresa' ? 'la empresa.' : 'al alumno.'));
      if (!f.division || !f.programa || !f.periodo) return App.feedback.show('error', 'Completa división, programa y periodo.');
      if (!f.perms.length) return App.feedback.show('error', 'Agrega al menos un permiso.');
      store().set({ rpmConfirm: 'grabar' });
    },
    'rpm.si': () => {
      const s = store().get(), f = form(), regs = (s.rpmRegs || SEED).slice();
      const firma = USUARIO + ' (' + hoy() + ')';
      const prev = regs.find((r) => r.id === s.rpmCur);
      const id = prev ? prev.id : Math.max.apply(null, regs.map((r) => r.id)) + 1;
      const reg = Object.assign({}, f, { id: id, num: prev ? prev.num : 'PM-' + String(1180 + id).padStart(6, '0'), creado: prev ? prev.creado : firma, actualizado: firma });
      store().set({ rpmRegs: prev ? regs.map((r) => (r.id === id ? reg : r)) : regs.concat([reg]), rpmCur: id, rpmForm: null, rpmEdit: false, rpmNew: false, rpmConfirm: null });
      App.feedback.show('success', 'Registro ' + reg.num + ' grabado correctamente.');
    },
    'rpm.eliminar': () => store().set({ rpmConfirm: 'eliminar' }),
    'rpm.eliminarOk': () => {
      const s = store().get();
      store().set(Object.assign(limpiar(), { rpmRegs: (s.rpmRegs || SEED).filter((r) => r.id !== s.rpmCur), rpmConfirm: null }));
      App.feedback.show('success', 'Registro eliminado.');
    },
  });

  App.permisosMejorada = { render };
})();
