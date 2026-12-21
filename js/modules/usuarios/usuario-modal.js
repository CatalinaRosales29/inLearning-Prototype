/**
 * Modal «Nuevo / Editar usuario» con validación por campo.
 * En Angular: UsuarioFormComponent (diálogo) con un FormGroup y validadores.
 *
 * Estado: uForm = { id, nombre, correo, rol, rolId, apps, estado } | null · uErr = { campo: mensaje }.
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
    store().set({ uErr: {}, uForm: Object.assign({ id: null, nombre: '', correo: '', rol: '', apps: [], estado: 'Activo' }, u) });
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
    if (!f.apps.length) err.apps = 'Selecciona al menos un aplicativo.';
    if (Object.keys(err).length) return store().set({ uErr: err });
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

  function sel(s, label, key, list) {
    return '<label class="field">' + label +
      App.PSelect.render({ id: 'usr-f-' + key, value: s.uForm[key], options: App.PSelect.options('', list), height: 42, ariaLabel: label, placeholder: 'Seleccionar', borderColor: s.uErr[key] ? 'var(--color-error-main)' : undefined, onChange: 'usrForm.field:' + key }) +
      error(s, key) + '</label>';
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
      '<button type="button" class="close-btn close-btn--sm" title="Cerrar" aria-label="Cerrar" data-click="usrForm.close">' + App.icon('close', 18) + '</button></div>' +
      '<div class="usr-modal__body">' +
      text(s, 'Nombre y apellido', 'nombre', 'text', 'Ej. Lucía Fernández') +
      text(s, 'Correo electrónico', 'correo', 'text', 'nombre@inlearning.edu.pe') +
      sel(s, 'Rol', 'rol', opcionesRol(s)) +
      sel(s, 'Estado', 'estado', D().ESTADOS) +
      '<div class="field field--full" role="group" aria-labelledby="usr-f-apps"><span id="usr-f-apps">Aplicativos</span><div class="usr-modal__apps">' +
      D().APLICATIVOS.map((a) => {
        const on = f.apps.includes(a.id);
        return '<button type="button" class="check-toggle check-toggle--boxed" role="checkbox" aria-checked="' + on + '" data-click="usrForm.app:' + a.id + '">' + App.ui.ck(on) + '<span>' + esc(a.nombre) + '</span></button>';
      }).join('') + '</div>' + error(s, 'apps') + '</div>' +
      '</div><div class="modal__foot">' +
      '<button type="button" class="btn btn--secondary" data-click="usrForm.close">Cancelar</button>' +
      '<button type="button" class="btn btn--primary" data-click="usrForm.save">' + (f.id ? 'Guardar cambios' : 'Crear usuario') + '</button>' +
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
    'usrForm.app': (ctx) => {
      const apps = store().get().uForm.apps;
      patch('apps', apps.includes(ctx.arg) ? apps.filter((a) => a !== ctx.arg) : apps.concat(ctx.arg));
    },
  });

  App.usuarioModal = { render };
})();
