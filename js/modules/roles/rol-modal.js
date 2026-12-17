/**
 * Modal «Nuevo / Editar rol»: datos del rol y matriz de permisos por módulo.
 * En los roles del sistema solo se puede cambiar la descripción.
 * En Angular: RolFormComponent (diálogo) con un FormGroup y validadores.
 *
 * Estado: rForm = { id, nombre, desc, sistema, estado, permisos } | null · rErr = { campo: mensaje }.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const store = () => App.ctx.store;
  const D = () => App.data.roles;
  const MAX_DESC = 60; // la descripción ocupa una sola línea en la tabla

  function open(r) {
    store().set({ rVer: null, rErr: {}, rForm: Object.assign({ id: null, nombre: '', desc: '', sistema: false, estado: 'Activo', permisos: {} }, r) });
    App.roles.foco(r && r.sistema ? 'rol-f-desc' : 'rol-f-nombre');
  }

  /** Si cambia el nombre, los usuarios que ya tenían el rol lo conservan. */
  function renombrar(s, antes, ahora) {
    const i = App.data.usuarios.ROLES.indexOf(antes);
    if (i >= 0) App.data.usuarios.ROLES[i] = ahora;
    return {
      usuarios: s.usuarios.map((u) => (u.rol === antes ? Object.assign({}, u, { rol: ahora }) : u)),
      uRol: s.uRol === antes ? ahora : s.uRol,
    };
  }

  function save() {
    const s = store().get();
    const norm = App.format.norm;
    const limpio = (t) => t.trim().replace(/\s+/g, ' ');
    const f = Object.assign({}, s.rForm, { nombre: limpio(s.rForm.nombre), desc: limpio(s.rForm.desc) });
    const err = {};
    if (!f.nombre) err.nombre = 'Ingresa el nombre del rol.';
    else if (s.roles.some((r) => r.id !== f.id && norm(r.nombre) === norm(f.nombre))) err.nombre = 'Ya existe un rol con este nombre.';
    if (!f.desc) err.desc = 'Describe el alcance del rol.';
    if (!App.roles.contar(f.permisos)) err.permisos = 'Selecciona al menos un permiso.';
    if (Object.keys(err).length) {
      store().set({ rErr: err });
      if (err.nombre || err.desc) App.roles.foco(err.nombre ? 'rol-f-nombre' : 'rol-f-desc');
      return;
    }
    if (f.id) {
      const antes = App.roles.buscar(s, f.id).nombre;
      store().set(Object.assign({ roles: s.roles.map((r) => (r.id === f.id ? f : r)), rForm: null }, antes !== f.nombre ? renombrar(s, antes, f.nombre) : null));
      App.feedback.show('success', 'Rol ' + f.nombre + ' actualizado');
    } else {
      f.id = s.nextRolId;
      const roles = s.roles.concat(f);
      // El nuevo rol queda al final: se abre la última página para que esté a la vista.
      const pg = Object.assign({}, s.pg, { rol: Object.assign({}, s.pg.rol, { page: Math.ceil(roles.length / s.pg.rol.size) }) });
      store().set({ roles: roles, nextRolId: f.id + 1, rForm: null, pg: pg });
      App.feedback.show('success', 'Rol ' + f.nombre + ' creado');
    }
  }

  const error = (s, k) => (s.rErr[k] ? '<span class="field-error" id="rol-e-' + k + '" role="alert">' + esc(s.rErr[k]) + '</span>' : '');

  function text(s, label, key, max, ph, disabled) {
    return '<label class="field">' + label +
      '<input id="rol-f-' + key + '" type="text" autocomplete="off" maxlength="' + max + '" class="' + App.cx('input rol-input', s.rErr[key] && 'is-error') + '" value="' + esc(s.rForm[key]) + '" placeholder="' + ph + '"' +
      (disabled ? ' disabled' : '') + (s.rErr[key] ? ' aria-invalid="true" aria-describedby="rol-e-' + key + '"' : '') + ' data-input="rolForm.field:' + key + '">' + error(s, key) + '</label>';
  }

  function matriz(s) {
    const f = s.rForm;
    const n = App.roles.contar(f.permisos);
    const todo = n === App.roles.TOTAL();
    const fila = ([id, label]) => {
      const p = f.permisos[id] || '';
      return '<div class="rol-mx__row" data-key="mx-' + id + '"><span>' + esc(label) + '</span>' +
        D().ACCIONES.map((a) => App.ui.ckBtn(p.includes(a[0]), { label: a[1] + ': ' + label, click: 'rolForm.perm:' + id + '.' + a[0] })).join('') +
        App.ui.ckBtn(p.length === D().TODAS.length, { label: 'Todos: ' + label, click: 'rolForm.modulo:' + id }) + '</div>';
    };
    return (
      '<div class="field" role="group" aria-labelledby="rol-f-perm"><div class="rol-mx__bar"><span id="rol-f-perm">Permisos <span class="opt" aria-live="polite">(' + n + ' de ' + App.roles.TOTAL() + ')</span></span>' +
      '<button type="button" class="check-toggle" role="checkbox" aria-checked="' + todo + '" data-click="rolForm.todos">' + App.ui.ck(todo) + '<span>Marcar todos</span></button></div>' +
      error(s, 'permisos') +
      '<div class="rol-mx"><div class="rol-mx__row rol-mx__row--head" aria-hidden="true"><span>Módulo</span>' + D().ACCIONES.map((a) => '<span>' + a[1] + '</span>').join('') + '<span>Todos</span></div>' +
      D().SECCIONES.map(([nombre, mods]) => '<div class="rol-mx__sec">' + esc(nombre) + '</div>' + mods.map(fila).join('')).join('') +
      '</div></div>'
    );
  }

  function render(s) {
    const f = s.rForm;
    if (!f) return '';
    return (
      '<div class="backdrop" data-key="rol-form"><div class="modal rol-modal" role="dialog" aria-modal="true" aria-labelledby="rol-form-title">' +
      '<div class="modal__head"><span id="rol-form-title" class="modal__title">' + (f.id ? 'Editar rol' : 'Nuevo rol') + '</span>' +
      '<button type="button" class="close-btn close-btn--sm" title="Cerrar" aria-label="Cerrar" data-click="rolForm.close">' + App.icon('close', 18) + '</button></div>' +
      '<div class="rol-modal__body">' +
      text(s, 'Nombre del rol', 'nombre', 40, 'Ej. Coordinador académico', f.sistema) +
      text(s, 'Descripción', 'desc', MAX_DESC, 'Describe en una línea el alcance del rol') +
      (f.sistema
        ? '<div class="rol-note" role="note">' + App.icon('lock', 18) + '<span>Es un rol protegido del sistema: conserva todos los permisos y siempre está activo. Solo puedes cambiar su descripción.</span></div>'
        : matriz(s)) +
      '</div><div class="modal__foot">' +
      '<button type="button" class="btn btn--secondary" data-click="rolForm.close">Cancelar</button>' +
      '<button type="button" class="btn btn--primary" data-click="rolForm.save">' + (f.id ? 'Guardar cambios' : 'Crear rol') + '</button>' +
      '</div></div></div>'
    );
  }

  /** Cambia un campo y borra su error. */
  const patch = (key, value) => store().set((s) => ({ rForm: Object.assign({}, s.rForm, { [key]: value }), rErr: Object.assign({}, s.rErr, { [key]: null }) }));
  const permisos = () => store().get().rForm.permisos;
  const setModulo = (id, p) => patch('permisos', Object.assign({}, permisos(), { [id]: p }));

  App.actions.register({
    'rol.new': () => open(null),
    'rol.edit': (ctx) => open(App.roles.buscar(store().get(), ctx.arg)),
    'rolForm.close': () => store().set({ rForm: null }),
    'rolForm.save': save,
    'rolForm.field': (ctx) => patch(ctx.arg, ctx.value),
    // Crear, editar y eliminar necesitan «Ver»: se marca sola y, al quitarla, se quitan las demás.
    'rolForm.perm': (ctx) => {
      const [id, a] = ctx.arg.split('.');
      const p = permisos()[id] || '';
      const queda = p.includes(a)
        ? (x) => a !== 'v' && x !== a && p.includes(x)
        : (x) => x === a || x === 'v' || p.includes(x);
      setModulo(id, D().TODAS.split('').filter(queda).join(''));
    },
    'rolForm.modulo': (ctx) => setModulo(ctx.arg, permisos()[ctx.arg] === D().TODAS ? '' : D().TODAS),
    'rolForm.todos': () => patch('permisos', App.roles.contar(permisos()) === App.roles.TOTAL() ? {} : D().todos()),
  });

  App.rolModal = { render };
})();
