/**
 * Modal «Nuevo / Editar usuario» con validación por campo.
 * En Angular: UsuarioFormComponent (diálogo) con un FormGroup y validadores.
 *
 * Estado: uForm = { id, nombre, correo, clave, rol, rolId, apps, estado } | null · uErr = { campo: mensaje } · uVerClave.
 * clave: contraseña nueva (obligatoria al crear; al editar, vacía conserva la actual). Se guarda en password.
 * La cuenta principal (App.db.esAdmin) siempre queda Activa y conserva su correo.
 * apps: instituciones asignadas (bloque «Alcance de Instituciones»); definen dónde opera el usuario.
 * El selector «Rol» se llena con los roles guardados en inlearning_roles (base y personalizados);
 * al guardar, el usuario queda en inlearning_usuarios con su rolId (lo escribe config-app.js).
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const store = () => App.ctx.store;
  const D = () => App.data.usuarios;

  function open(u) {
    store().set({ uErr: {}, uVerClave: false, uForm: Object.assign({ id: null, nombre: '', correo: '', rol: '', apps: [], estado: 'Activo' }, u, { clave: '' }) });
    requestAnimationFrame(() => { const el = document.getElementById('usr-f-nombre'); if (el) el.focus(); });
  }

  function save() {
    const s = store().get();
    const f = Object.assign({}, s.uForm, { nombre: s.uForm.nombre.trim().replace(/\s+/g, ' '), correo: s.uForm.correo.trim().toLowerCase() });
    const err = {};
    if (f.nombre.split(' ').length < 2) err.nombre = 'Ingresa nombre y apellido.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.correo)) err.correo = 'Ingresa un correo válido.';
    else if (s.usuarios.some((u) => u.id !== f.id && u.correo === f.correo)) err.correo = 'Ya existe un usuario con este correo.';
    const rol = s.roles.find((r) => r.nombre === f.rol);
    if (!rol) err.rol = 'Selecciona un rol.';
    else f.rolId = rol.id;
    const prev = f.id && s.usuarios.find((u) => u.id === f.id);
    if (App.db.esAdmin(prev)) {
      if (f.correo !== prev.correo) err.correo = 'El correo de la cuenta principal no se puede cambiar.';
      f.estado = 'Activo';
    }
    if (!f.id && !f.clave) err.clave = 'Ingresa una contraseña.';
    else if (f.clave && f.clave.length < 8) err.clave = 'La contraseña debe tener al menos 8 caracteres.';
    if (!f.apps.length) err.apps = 'Selecciona al menos una institución.';
    // Se guardan en el orden del catálogo, no en el orden en que se marcaron.
    else f.apps = ORDEN.filter((i) => f.apps.includes(i));
    if (Object.keys(err).length) return store().set({ uErr: err });
    if (f.clave) f.password = f.clave;
    delete f.clave;
    if (f.id) {
      store().set({ usuarios: s.usuarios.map((u) => (u.id === f.id ? f : u)), uForm: null });
      App.feedback.show('success', 'Usuario ' + f.nombre + ' actualizado');
    } else {
      f.id = s.nextUsrId;
      // El nuevo registro va primero: se limpian los filtros para que quede a la vista.
      store().set(Object.assign({ usuarios: [f].concat(s.usuarios), nextUsrId: f.id + 1, uForm: null }, App.usuarios.SIN_FILTROS, App.usuarios.primeraPagina(s)));
      App.feedback.show('success', 'Usuario ' + f.nombre + ' creado');
    }
  }

  const error = (s, k) => (s.uErr[k] ? '<span class="field-error" id="usr-e-' + k + '" role="alert">' + esc(s.uErr[k]) + '</span>' : '');

  function text(s, label, key, type, ph) {
    return '<label class="field field--full">' + label +
      '<input id="usr-f-' + key + '" type="' + type + '" autocomplete="off" class="' + App.cx('input', s.uErr[key] && 'is-error') + '" value="' + esc(s.uForm[key]) + '" placeholder="' + ph + '"' +
      (s.uErr[key] ? ' aria-invalid="true" aria-describedby="usr-e-' + key + '"' : '') + ' data-input="usrForm.field:' + key + '">' + error(s, key) + '</label>';
  }

  function sel(s, label, key, list, o) {
    o = o || {};
    return '<label class="field">' + label +
      App.PSelect.render({ id: 'usr-f-' + key, value: s.uForm[key], options: App.PSelect.options('', list), height: 42, ariaLabel: label, placeholder: 'Seleccionar', disabled: !!o.disabled, borderColor: s.uErr[key] ? 'var(--color-error-main)' : undefined, onChange: 'usrForm.field:' + key }) +
      (o.hint ? '<span class="usr-hint">' + esc(o.hint) + '</span>' : '') + error(s, key) + '</label>';
  }

  /** Contraseña con botón de mostrar/ocultar (ojo) a la derecha. */
  function clave(s) {
    const ver = !!s.uVerClave;
    const label = ver ? 'Ocultar contraseña' : 'Mostrar contraseña';
    return '<label class="field field--full">Contraseña' +
      '<span class="usr-pass"><input id="usr-f-clave" type="' + (ver ? 'text' : 'password') + '" autocomplete="new-password" class="' + App.cx('input usr-pass__input', s.uErr.clave && 'is-error') + '" value="' + esc(s.uForm.clave) + '"' +
      ' placeholder="' + (s.uForm.id ? 'Deja en blanco para mantener la actual' : 'Mínimo 8 caracteres') + '"' +
      (s.uErr.clave ? ' aria-invalid="true" aria-describedby="usr-e-clave"' : '') + ' data-input="usrForm.field:clave">' +
      '<button type="button" class="usr-pass__eye" title="' + label + '" aria-label="' + label + '" aria-pressed="' + ver + '" aria-controls="usr-f-clave" data-click="usrForm.verClave">' +
      App.icon(ver ? 'eyeOff' : 'eye', 18) + '</button></span>' + error(s, 'clave') + '</label>';
  }

  /** Instituciones (apps del usuario) en el orden del bloque: Zegel IPAE, IDAT, Corriente Alterna, ITS. */
  const ORDEN = ['zegel', 'idat', 'ca', 'its'];
  const nombreInst = (id) => (D().APLICATIVOS.find((a) => a.id === id) || { nombre: id }).nombre;

  /** «Alcance de Instituciones»: mismo bloque que tenía el modal de Roles, conectado a uForm.apps. */
  function alcance(s) {
    const sel = s.uForm.apps;
    const n = ORDEN.filter((i) => sel.includes(i)).length;
    const mixto = n > 0 && n < ORDEN.length;
    const chip = (id) => {
      const on = sel.includes(id);
      return '<button type="button" class="' + App.cx('rol-inst', on && 'is-on') + '" role="checkbox" aria-checked="' + on + '" data-click="usrForm.app:' + id + '">' +
        '<span class="rol-inst__ck" aria-hidden="true">' + (on ? App.icon('check', 11, { sw: 3.2 }) : '') + '</span>' +
        '<span class="rol-inst__name" title="' + esc(nombreInst(id)) + '">' + esc(nombreInst(id)) + '</span></button>';
    };
    return (
      '<section class="' + App.cx('rol-box usr-alcance', s.uErr.apps && 'is-error') + '" role="group" aria-labelledby="usr-alc-title" aria-describedby="usr-alc-sub">' +
      '<div class="rol-box__head"><div class="rol-box__text">' +
      '<span id="usr-alc-title" class="rol-box__title">Alcance de Instituciones</span>' +
      '<span id="usr-alc-sub" class="rol-box__sub">Selecciona las escuelas donde este usuario tendrá acceso operativo</span></div>' +
      '<button type="button" class="check-toggle rol-all" role="checkbox" aria-checked="' + (mixto ? 'mixed' : n === ORDEN.length) + '" data-click="usrForm.appTodas">' +
      (mixto ? '<span class="ck is-on" aria-hidden="true"><span class="rol-all__dash"></span></span>' : App.ui.ck(n === ORDEN.length)) +
      '<span>Todas (' + ORDEN.length + ')</span></button></div>' +
      '<div class="rol-insts">' + ORDEN.map(chip).join('') + '</div>' +
      error(s, 'apps') +
      '</section>'
    );
  }

  /** Roles activos guardados; el rol actual del usuario se conserva aunque esté desactivado. */
  function opcionesRol(s) {
    return s.roles.filter((r) => r.estado === 'Activo' || r.nombre === s.uForm.rol).map((r) => r.nombre);
  }

  function render(s) {
    const f = s.uForm;
    if (!f) return '';
    return (
      '<div class="backdrop" data-key="usr-modal"><div class="modal usr-modal" role="dialog" aria-modal="true" aria-labelledby="usr-modal-title">' +
      '<div class="modal__head"><span id="usr-modal-title" class="modal__title">' + (f.id ? 'Editar usuario' : 'Nuevo usuario') + '</span>' +
      '<button type="button" class="close-btn close-btn--small" title="Cerrar" aria-label="Cerrar" data-click="usrForm.close">' + App.icon('close', 18) + '</button></div>' +
      '<div class="usr-modal__body">' +
      text(s, 'Nombre y apellido', 'nombre', 'text', 'Ej. Lucía Fernández') +
      text(s, 'Correo electrónico', 'correo', 'text', 'nombre@inlearning.edu.pe') +
      clave(s) +
      sel(s, 'Rol', 'rol', opcionesRol(s)) +
      // La cuenta principal siempre está activa: su Estado no se puede cambiar.
      (App.db.esAdmin(s.usuarios.find((u) => u.id === f.id)) ? sel(s, 'Estado', 'estado', D().ESTADOS, { disabled: true, hint: 'La cuenta principal siempre está activa.' }) : sel(s, 'Estado', 'estado', D().ESTADOS)) +
      alcance(s) +
      '</div><div class="modal__foot">' +
      '<button type="button" class="btn btn--medium btn--secondary" data-click="usrForm.close">Cancelar</button>' +
      '<button type="button" class="btn btn--medium btn--primary" data-click="usrForm.save">' + (f.id ? 'Guardar cambios' : 'Crear usuario') + '</button>' +
      '</div></div></div>'
    );
  }

  /** Cambia un campo y borra su error. */
  const patch = (key, value) => store().set((s) => ({ uForm: Object.assign({}, s.uForm, { [key]: value }), uErr: Object.assign({}, s.uErr, { [key]: null }) }));

  App.actions.register({
    'usr.new': () => open(null),
    'usr.edit': (ctx) => open(store().get().usuarios.find((u) => u.id === Number(ctx.arg))),
    'usrForm.close': () => store().set({ uForm: null }),
    'usrForm.save': save,
    'usrForm.field': (ctx) => patch(ctx.arg, ctx.value),
    'usrForm.verClave': () => {
      const el = document.getElementById('usr-f-clave');
      const pos = el && el.selectionStart;
      store().set((s) => ({ uVerClave: !s.uVerClave }));
      // El foco vuelve al campo con el cursor donde estaba.
      requestAnimationFrame(() => { const i = document.getElementById('usr-f-clave'); if (i) { i.focus(); if (pos != null) i.setSelectionRange(pos, pos); } });
    },
    'usrForm.app': (ctx) => {
      const apps = store().get().uForm.apps;
      patch('apps', apps.includes(ctx.arg) ? apps.filter((a) => a !== ctx.arg) : apps.concat(ctx.arg));
    },
    'usrForm.appTodas': () => {
      const apps = store().get().uForm.apps;
      patch('apps', ORDEN.every((i) => apps.includes(i)) ? [] : ORDEN.slice());
    },
  });

  App.usuarioModal = { render };
})();
