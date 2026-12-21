/**
 * Configuración › Usuarios: filtros, búsqueda, tabla paginada y acciones por fila
 * (editar, restablecer contraseña, eliminar).
 * En Angular: UsuariosComponent + UsuariosService.
 *
 * Estado: usuarios, uApp, uRol, uEstado, uSearch, pg.usr, uConfirm = { tipo: 'reset' | 'del', id }.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const store = () => App.ctx.store;
  const D = () => App.data.usuarios;

  const SIN_FILTROS = { uApp: 'Todos', uRol: 'Todos', uEstado: 'Todos', uSearch: '' };
  const primeraPagina = (s) => ({ pg: Object.assign({}, s.pg, { usr: Object.assign({}, s.pg.usr, { page: 1 }) }) });

  function filtered(s) {
    const q = App.format.norm(s.uSearch);
    return s.usuarios.filter((u) =>
      (s.uApp === 'Todos' || u.apps.includes(s.uApp)) &&
      (s.uRol === 'Todos' || u.rol === s.uRol) &&
      (s.uEstado === 'Todos' || u.estado === s.uEstado) &&
      (!q || App.format.norm(u.nombre + ' ' + u.correo).includes(q))
    );
  }

  function row(u) {
    return (
      '<tr class="tbl__row tbl__row--hover" data-key="u-' + u.id + '">' +
      '<td class="usr-td usr-td--first"><span class="usr-name__text">' + esc(u.nombre) + '</span></td>' +
      '<td class="usr-td usr-mail">' + esc(u.correo) + '</td>' +
      '<td class="usr-td">' + esc(u.rol) + '</td>' +
      '<td class="usr-td">' + App.ui.avatares(D().APLICATIVOS.filter((a) => u.apps.includes(a.id))) + '</td>' +
      '<td class="usr-td">' + App.ui.estado(u.estado) + '</td>' +
      '<td class="usr-td usr-td--last"><div class="row-actions">' +
      // Acciones según los permisos del rol de quien inició sesión (Configuración › Usuarios).
      (App.access.can('usuarios.e') ? App.ui.accion('editar', { nombre: u.nombre, click: 'usr.edit:' + u.id }) +
        App.ui.accion('contrasena', { nombre: u.nombre, click: 'usr.askReset:' + u.id }) : '') +
      // La cuenta principal (Administrador general) no se puede eliminar: su botón queda deshabilitado.
      (App.access.can('usuarios.d') ? App.ui.accion('eliminar', App.db.esAdmin(u) ? { nombre: u.nombre, label: 'Cuenta principal protegida' } : { nombre: u.nombre, click: 'usr.askDel:' + u.id }) : '') +
      '</div></td></tr>'
    );
  }

  const COLS = [['18.5%', 'NOMBRE Y APELLIDO', 'usr-th--first'], ['23%', 'CORREO ELECTRÓNICO'], ['18%', 'ROL'], ['13.5%', 'APLICATIVOS'], ['12%', 'ESTADO'], ['15%', 'ACCIONES', 'usr-th--last th-acc']];

  function filter(label, key, value, cls, options) {
    return '<label class="field usr-filter ' + cls + '">' + label +
      App.PSelect.render({ id: 'usr-' + key, value: value, options: options, height: 40, ariaLabel: label, onChange: 'usr.set:' + key }) + '</label>';
  }

  function render(s) {
    const o = App.PSelect.options;
    const list = filtered(s);
    const paged = App.Paginator.slice(s, 'usr', list, 'usuarios');
    return (
      '<div data-key="usuarios">' +
      App.ui.crumbs(['Inicio', 'Configuración'], 'Usuarios') +
      App.ui.pageHead(
        'Usuarios',
        'Administra las cuentas de la plataforma, su rol y los aplicativos a los que pueden ingresar.',
        App.access.can('usuarios.c') ? '<button type="button" class="btn btn--primary page-head__action" data-click="usr.new">' + App.icon('plus', 16) + 'Nuevo usuario</button>' : ''
      ) +
      '<div class="module-card usr-card"><div class="usr-toolbar"><div class="usr-filters">' +
      filter('Aplicativo', 'uApp', s.uApp, 'usr-filter--app', o('Todos=Todos', D().APLICATIVOS, 'id', 'nombre')) +
      filter('Rol', 'uRol', s.uRol, 'usr-filter--rol', o('Todos=Todos', s.roles.map((r) => r.nombre))) +
      filter('Estado', 'uEstado', s.uEstado, 'usr-filter--estado', o('Todos=Todos', D().ESTADOS)) +
      '<button type="button" class="btn btn--secondary" data-click="usr.clear">' + App.icon('Sync', 16) + 'Limpiar</button></div>' +
      '<div class="search usr-search"><span class="search__icon">' + App.icon('search', 17, { stroke: 'var(--color-gray-500)' }) + '</span>' +
      '<input class="search__input" value="' + esc(s.uSearch) + '" placeholder="Buscar usuario..." aria-label="Buscar por nombre o correo" data-input="usr.set:uSearch"></div></div>' +
      '<div class="tbl-scroll"><table class="tbl tbl--ancha"><thead><tr class="tbl__head">' +
      COLS.map((c) => '<th class="' + (c[2] || '') + '" style="width:' + c[0] + '">' + c[1] + '</th>').join('') +
      '</tr></thead><tbody>' + paged.rows.map(row).join('') + '</tbody></table></div>' +
      (list.length ? '' : '<div class="empty-state">No se encontraron usuarios con los filtros aplicados.</div>') +
      App.Paginator.render(paged.pager) +
      '</div></div>'
    );
  }

  /** Confirmación de restablecer contraseña o de eliminar. */
  function dialog(s) {
    const c = s.uConfirm;
    const u = c && s.usuarios.find((x) => x.id === c.id);
    if (!u) return '';
    const quien = esc(u.nombre) + '&nbsp;· <strong>' + esc(u.correo) + '</strong>';
    if (c.tipo === 'del') {
      return App.ui.dialogo({
        key: 'usr-del', tipo: 'error', icon: 'trashLg', titulo: '¿Eliminar este usuario?', desc: quien,
        nota: 'Esta acción es permanente y la persona perderá el acceso a la plataforma.',
        no: ['Cancelar', 'usr.cancel'], si: ['Sí, eliminar', 'usr.del'],
      });
    }
    return App.ui.dialogo({
      key: 'usr-reset', tipo: 'warning', icon: 'lock', titulo: '¿Restablecer la contraseña?', desc: quien,
      nota: 'Enviaremos a este correo un enlace para crear una nueva contraseña.',
      no: ['Cancelar', 'usr.cancel'], si: ['Restablecer', 'usr.reset'],
    });
  }

  const ask = (tipo) => (ctx) => store().set({ uConfirm: { tipo: tipo, id: Number(ctx.arg) } });
  const elegido = () => {
    const s = store().get();
    return s.uConfirm && s.usuarios.find((u) => u.id === s.uConfirm.id);
  };

  App.actions.register({
    'usr.set': (ctx) => store().set((s) => Object.assign({ [ctx.arg]: ctx.value }, primeraPagina(s))),
    'usr.clear': () => store().set((s) => Object.assign({}, SIN_FILTROS, primeraPagina(s))),
    'usr.askReset': ask('reset'),
    'usr.askDel': (ctx) => {
      const u = store().get().usuarios.find((x) => x.id === Number(ctx.arg));
      if (App.db.esAdmin(u)) return App.feedback.show('error', 'La cuenta principal está protegida y no se puede eliminar');
      if (u && u.correo === App.access.perfil().email) return App.feedback.show('error', 'No puedes eliminar tu propia cuenta');
      ask('del')(ctx);
    },
    'usr.cancel': () => store().set({ uConfirm: null }),
    'usr.reset': () => {
      const u = elegido();
      store().set({ uConfirm: null });
      if (u) App.feedback.show('success', 'Enlace enviado a ' + u.correo);
    },
    'usr.del': () => {
      const u = elegido();
      if (App.db.esAdmin(u)) return store().set({ uConfirm: null });
      store().set((s) => ({ usuarios: s.usuarios.filter((x) => x !== u), uConfirm: null }));
      if (u) App.feedback.show('success', 'Usuario ' + u.nombre + ' eliminado');
    },
  });

  App.usuarios = { render, dialog, SIN_FILTROS, primeraPagina };
})();
