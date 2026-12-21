/**
 * Modal «Nuevo / Editar rol»: datos básicos, alcance de instituciones y permisos
 * en acordeones por módulo (cada uno despliega sus submódulos y acciones).
 * En los roles del sistema solo se puede cambiar la descripción.
 * En Angular: RolFormComponent (diálogo) con un FormGroup y validadores.
 *
 * Estado: rForm = { id, nombre, desc, sistema, estado, insts, permisos } | null
 *         rErr = { campo: mensaje } · rOpen = índices de los módulos desplegados.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const store = () => App.ctx.store;
  const D = () => App.data.roles;
  const MAX_DESC = 60; // la descripción ocupa una sola línea en la tabla

  const instNombre = (id) => App.data.instituciones.short[id] || id;
  /** Permisos activos de una lista de submódulos ([id, etiqueta]). */
  const contarMods = (permisos, mods) => mods.reduce((n, m) => n + (permisos[m[0]] || '').length, 0);
  const totalMods = (mods) => mods.length * D().TODAS.length;

  function open(r) {
    const base = { id: null, nombre: '', desc: '', sistema: false, estado: 'Activo', insts: [], permisos: {} };
    const f = Object.assign(base, r);
    f.insts = (f.insts || []).slice();
    store().set({ rVer: null, rErr: {}, rOpen: [0], rForm: f });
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
    // Se guardan en el orden del catálogo, no en el orden en que se marcaron.
    f.insts = D().INSTITUCIONES.filter((i) => f.insts.includes(i));
    const err = {};
    if (!f.nombre) err.nombre = 'Ingresa el nombre del rol.';
    else if (s.roles.some((r) => r.id !== f.id && norm(r.nombre) === norm(f.nombre))) err.nombre = 'Ya existe un rol con este nombre.';
    if (!f.desc) err.desc = 'Describe el alcance del rol.';
    if (!f.sistema && !f.insts.length) err.insts = 'Selecciona al menos una institución.';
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

  /* ---------- Alcance de instituciones ---------- */

  function alcance(s) {
    const sel = s.rForm.insts;
    const todas = D().INSTITUCIONES;
    const n = todas.filter((i) => sel.includes(i)).length;
    const mixto = n > 0 && n < todas.length;
    const chip = (id) => {
      const on = sel.includes(id);
      return '<button type="button" class="' + App.cx('rol-inst', on && 'is-on') + '" role="checkbox" aria-checked="' + on + '" data-click="rolForm.inst:' + id + '">' +
        '<span class="rol-inst__ck" aria-hidden="true">' + (on ? App.icon('check', 11, { sw: 3.2 }) : '') + '</span>' +
        '<span class="rol-inst__name">' + esc(instNombre(id)) + '</span></button>';
    };
    return (
      '<section class="' + App.cx('rol-box', s.rErr.insts && 'is-error') + '" role="group" aria-labelledby="rol-alc-title" aria-describedby="rol-alc-sub">' +
      '<div class="rol-box__head"><div class="rol-box__text">' +
      '<span id="rol-alc-title" class="rol-box__title">Alcance de Instituciones</span>' +
      '<span id="rol-alc-sub" class="rol-box__sub">Selecciona las escuelas donde este rol tendrá acceso operativo</span></div>' +
      '<button type="button" class="check-toggle rol-all" role="checkbox" aria-checked="' + (mixto ? 'mixed' : n === todas.length) + '" data-click="rolForm.instTodas">' +
      (mixto ? '<span class="ck is-on" aria-hidden="true"><span class="rol-all__dash"></span></span>' : App.ui.ck(n === todas.length)) +
      '<span>Todas (' + todas.length + ')</span></button></div>' +
      '<div class="rol-insts">' + todas.map(chip).join('') + '</div>' +
      error(s, 'insts') +
      '</section>'
    );
  }

  /* ---------- Permisos: acordeones por módulo ---------- */

  function fila(p, [id, label]) {
    const q = p[id] || '';
    const todo = q.length === D().TODAS.length;
    return (
      '<div class="rol-sub" role="group" aria-label="' + esc(label) + '">' +
      '<span class="rol-sub__name">' + esc(label) + '</span>' +
      '<div class="rol-pills">' +
      D().ACCIONES.map(([a, txt]) => {
        const on = q.includes(a);
        return '<button type="button" class="' + App.cx('rol-pill', on && 'is-on') + '" aria-pressed="' + on + '" aria-label="' + txt + ': ' + esc(label) + '" data-click="rolForm.perm:' + id + '.' + a + '">' +
          (on ? App.icon('check', 12, { sw: 3 }) : '') + '<span>' + txt + '</span></button>';
      }).join('') +
      '</div>' +
      '<button type="button" class="rol-sub__all" role="checkbox" aria-checked="' + todo + '" aria-label="Todos: ' + esc(label) + '" data-click="rolForm.modulo:' + id + '">' +
      App.ui.ck(todo) + '<span aria-hidden="true">Todos</span></button>' +
      '</div>'
    );
  }

  /** Un módulo: la cabecera entera despliega o pliega; «Marcar módulo» tiene su propia acción. */
  function acordeon(s, [nombre, mods], i) {
    const p = s.rForm.permisos;
    const open = s.rOpen.includes(i);
    const n = contarMods(p, mods);
    const total = totalMods(mods);
    return (
      '<div class="' + App.cx('rol-acc', open && 'is-open', n > 0 && 'is-active') + '" data-key="rol-acc-' + i + '">' +
      '<div class="rol-acc__head" data-click="rolForm.acc:' + i + '">' +
      '<button type="button" class="rol-acc__toggle" id="rol-acc-h-' + i + '" aria-expanded="' + open + '" aria-controls="rol-acc-p-' + i + '">' + esc(nombre) + '</button>' +
      '<span class="' + App.cx('rol-acc__count', n > 0 && 'is-on') + '" aria-label="' + n + ' de ' + total + ' permisos activos">' + n + '/' + total + '</span>' +
      '<button type="button" class="btn btn--secondary rol-mini" data-click="rolForm.seccion:' + i + '">' + (n === total ? 'Quitar módulo' : 'Marcar módulo') + '</button>' +
      '<span class="rol-acc__chev" aria-hidden="true">' + App.icon('chevDown', 18) + '</span>' +
      '</div>' +
      // Siempre en el DOM para animar la altura; cerrado queda inerte (fuera del foco y del lector).
      '<div class="rol-acc__panel" id="rol-acc-p-' + i + '" role="region" aria-labelledby="rol-acc-h-' + i + '"' + (open ? '' : ' inert') + '>' +
      '<div class="rol-acc__inner"><div class="rol-acc__list">' + mods.map((m) => fila(p, m)).join('') + '</div></div></div>' +
      '</div>'
    );
  }

  function permisosPanel(s) {
    const n = App.roles.contar(s.rForm.permisos);
    const total = App.roles.TOTAL();
    return (
      '<section class="rol-perm" role="group" aria-labelledby="rol-f-perm">' +
      '<div class="rol-perm__bar"><div class="rol-perm__title"><span id="rol-f-perm">Permisos del rol</span>' +
      '<span class="rol-badge" aria-live="polite">' + n + ' de ' + total + ' activos</span></div>' +
      '<div class="rol-perm__acts">' +
      '<button type="button" class="btn btn--secondary rol-mini" data-click="rolForm.todos:1"' + (n === total ? ' disabled' : '') + '>Marcar todo</button>' +
      '<button type="button" class="btn btn--secondary rol-mini" data-click="rolForm.todos:0"' + (n === 0 ? ' disabled' : '') + '>Quitar todo</button>' +
      '</div></div>' +
      error(s, 'permisos') +
      '<div class="' + App.cx('rol-accs', s.rErr.permisos && 'is-error') + '">' + D().SECCIONES.map((sec, k) => acordeon(s, sec, k)).join('') + '</div>' +
      '</section>'
    );
  }

  function render(s) {
    const f = s.rForm;
    if (!f) return '';
    return (
      '<div class="backdrop" data-key="rol-form"><div class="modal rol-modal rol-modal--form" role="dialog" aria-modal="true" aria-labelledby="rol-form-title">' +
      '<div class="modal__head"><span id="rol-form-title" class="modal__title">' + (f.id ? 'Editar rol' : 'Nuevo rol') + '</span>' +
      '<button type="button" class="close-btn close-btn--sm" title="Cerrar" aria-label="Cerrar" data-click="rolForm.close">' + App.icon('close', 18) + '</button></div>' +
      '<div class="rol-modal__body">' +
      '<div class="rol-basic">' +
      text(s, 'Nombre del rol', 'nombre', 40, 'Ej. Coordinador académico', f.sistema) +
      text(s, 'Descripción', 'desc', MAX_DESC, 'Describe en una línea el alcance del rol') +
      '</div>' +
      (f.sistema
        ? '<div class="rol-note" role="note">' + App.icon('lock', 18) + '<span>Es un rol protegido del sistema: conserva todos los permisos en todas las instituciones y siempre está activo. Solo puedes cambiar su descripción.</span></div>'
        : alcance(s) + permisosPanel(s)) +
      '</div><div class="modal__foot">' +
      '<button type="button" class="btn btn--secondary" data-click="rolForm.close">Cancelar</button>' +
      '<button type="button" class="btn btn--primary" data-click="rolForm.save">' + (f.id ? 'Guardar cambios' : 'Crear rol') + '</button>' +
      '</div></div></div>'
    );
  }

  /** Cambia un campo y borra su error. */
  const patch = (key, value, errKey) => store().set((s) => ({ rForm: Object.assign({}, s.rForm, { [key]: value }), rErr: Object.assign({}, s.rErr, { [errKey || key]: null }) }));
  const permisos = () => store().get().rForm.permisos;
  const setPermisos = (p) => patch('permisos', p);
  const setModulo = (id, p) => setPermisos(Object.assign({}, permisos(), { [id]: p }));
  const insts = () => store().get().rForm.insts;

  App.actions.register({
    'rol.new': () => open(null),
    'rol.edit': (ctx) => open(App.roles.buscar(store().get(), ctx.arg)),
    'rolForm.close': () => store().set({ rForm: null }),
    'rolForm.save': save,
    'rolForm.field': (ctx) => patch(ctx.arg, ctx.value),

    // Alcance: una institución o todas.
    'rolForm.inst': (ctx) => {
      const sel = insts();
      patch('insts', sel.includes(ctx.arg) ? sel.filter((i) => i !== ctx.arg) : sel.concat(ctx.arg));
    },
    'rolForm.instTodas': () => {
      const todas = D().INSTITUCIONES;
      patch('insts', todas.every((i) => insts().includes(i)) ? [] : todas.slice());
    },

    // Acordeones: varios pueden estar abiertos; lo marcado se conserva aunque se plieguen.
    'rolForm.acc': (ctx) => {
      const k = Number(ctx.arg);
      const abiertos = store().get().rOpen;
      store().set({ rOpen: abiertos.includes(k) ? abiertos.filter((x) => x !== k) : abiertos.concat(k) });
    },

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
    // Marca (o quita, si ya estaba completo) todos los submódulos del módulo abierto.
    'rolForm.seccion': (ctx) => {
      const mods = D().SECCIONES[Number(ctx.arg)][1];
      const p = Object.assign({}, permisos());
      const lleno = contarMods(p, mods) === totalMods(mods);
      mods.forEach((m) => { p[m[0]] = lleno ? '' : D().TODAS; });
      setPermisos(p);
      const k = Number(ctx.arg);
      if (!lleno && !store().get().rOpen.includes(k)) store().set({ rOpen: store().get().rOpen.concat(k) });
    },
    'rolForm.todos': (ctx) => setPermisos(ctx.arg === '1' ? D().todos() : {}),
  });

  App.rolModal = { render };
})();
