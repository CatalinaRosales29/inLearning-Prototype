/**
 * Configuración › Roles: tabla paginada, detalle del rol y cambio de estado.
 * En Angular: RolesComponent + RolesService.
 *
 * Estado: roles, pg.rol, rVer = id del rol en detalle | null, rConfirm = id del rol que cambia de estado | null.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const store = () => App.ctx.store;
  const D = () => App.data.roles;

  const buscar = (s, id) => s.roles.find((r) => r.id === Number(id));
  const contar = (permisos) => D().MODULOS.reduce((n, m) => n + (permisos[m] || '').length, 0);
  const TOTAL = () => D().MODULOS.length * D().TODAS.length;
  const usuariosDe = (s, r) => s.usuarios.filter((u) => u.rol === r.nombre).length;
  const plural = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);

  function permisosTxt(r) {
    const n = contar(r.permisos);
    return n === TOTAL() ? 'Todos (' + n + ')' : plural(n, 'permiso', 'permisos');
  }

  const sistema = (r) => (r.sistema ? '<span class="chip chip--soft chip--neutral">Sistema</span>' : '');

  function row(r) {
    const on = r.estado === 'Activo';
    return (
      '<tr class="tbl__row tbl__row--hover" data-key="r-' + r.id + '">' +
      '<td class="usr-td usr-td--first"><div class="rol-name"><span class="usr-name__text">' + esc(r.nombre) + '</span>' + sistema(r) + '</div></td>' +
      '<td class="usr-td rol-desc" title="' + esc(r.desc) + '">' + esc(r.desc) + '</td>' +
      '<td class="usr-td"><span class="chip chip--estado chip--neutral">' + permisosTxt(r) + '</span></td>' +
      '<td class="usr-td">' + App.ui.estado(r.estado) + '</td>' +
      '<td class="usr-td usr-td--last"><div class="row-actions">' +
      App.ui.accion('ver', { nombre: r.nombre, click: 'rol.ver:' + r.id }) +
      // Editar y activar/desactivar exigen «Editar» en Configuración › Roles para quien inició sesión.
      (App.access.can('roles.e') ? App.ui.accion('editar', { nombre: r.nombre, click: 'rol.edit:' + r.id }) : '') +
      (r.sistema
        ? App.ui.accion('protegido', { nombre: r.nombre, label: 'Rol protegido del sistema' })
        : App.access.can('roles.e') ? App.ui.accion(on ? 'desactivar' : 'activar', { nombre: r.nombre, click: 'rol.askEstado:' + r.id }) : '') +
      '</div></td></tr>'
    );
  }

  const COLS = [['25.5%', 'ROL', 'usr-th--first'], ['32%', 'DESCRIPCIÓN'], ['13%', 'PERMISOS'], ['12.5%', 'ESTADO'], ['17%', 'ACCIONES', 'usr-th--last th-acc']];

  function render(s) {
    const paged = App.Paginator.slice(s, 'rol', s.roles, 'roles');
    return (
      '<div data-key="roles">' +
      App.ui.crumbs(['Configuración'], 'Roles') +
      App.ui.pageHead(
        'Roles',
        'Define los roles de la plataforma y los permisos que otorga cada uno.',
        App.access.can('roles.c') ? '<button type="button" class="btn btn--primary page-head__action" data-click="rol.new">' + App.icon('plus', 16) + 'Nuevo rol</button>' : ''
      ) +
      '<div class="module-card usr-card"><table class="tbl tbl--ancha rol-tbl"><thead><tr class="tbl__head tbl__head--nobt">' +
      COLS.map((c) => '<th class="' + (c[2] || '') + '" style="width:' + c[0] + '">' + c[1] + '</th>').join('') +
      '</tr></thead><tbody>' + paged.rows.map(row).join('') + '</tbody></table>' +
      App.Paginator.render(paged.pager) +
      '</div></div>'
    );
  }

  /** Modal «Detalle del rol»: solo lectura. */
  function detalle(s) {
    const r = buscar(s, s.rVer);
    if (!r) return '';
    const dato = (k, v) => '<div class="confirm__row"><dt>' + k + '</dt><dd>' + v + '</dd></div>';
    const secciones = D().SECCIONES.map(([nombre, mods]) => {
      const con = mods.filter((m) => r.permisos[m[0]]);
      if (!con.length) return '';
      return '<section class="rol-sec"><h3 class="rol-sec__title">' + esc(nombre) + '</h3>' + con.map(([id, label]) =>
        '<div class="rol-sec__row"><span>' + esc(label) + '</span><span class="rol-sec__chips">' +
        D().ACCIONES.filter((a) => r.permisos[id].includes(a[0])).map((a) => '<span class="chip chip--soft chip--neutral">' + a[1] + '</span>').join('') +
        '</span></div>').join('') + '</section>';
    }).join('');
    return (
      '<div class="backdrop" data-key="rol-ver"><div class="modal rol-modal" role="dialog" aria-modal="true" aria-labelledby="rol-ver-title">' +
      '<div class="modal__head"><span id="rol-ver-title" class="modal__title">Detalle del rol</span>' +
      '<button type="button" id="rol-ver-close" class="close-btn close-btn--sm" title="Cerrar" aria-label="Cerrar" data-click="rol.cerrar">' + App.icon('close', 18) + '</button></div>' +
      '<div class="rol-modal__body" tabindex="0" role="region" aria-labelledby="rol-ver-title">' +
      '<dl class="confirm__summary">' +
      dato('Rol', '<span class="rol-name"><span>' + esc(r.nombre) + '</span>' + sistema(r) + '</span>') +
      dato('Descripción', esc(r.desc)) +
      dato('Alcance', esc((r.insts || []).map((i) => App.data.instituciones.short[i] || i).join(' · ') || 'Sin instituciones')) +
      dato('Estado', App.ui.estado(r.estado)) +
      dato('Permisos', permisosTxt(r)) +
      dato('Asignado a', plural(usuariosDe(s, r), 'usuario', 'usuarios')) +
      '</dl>' + secciones + '</div>' +
      '<div class="' + App.cx('modal__foot', !App.access.can('roles.e') && 'aud-foot') + '"><button type="button" class="btn btn--secondary" data-click="rol.cerrar">Cerrar</button>' +
      (App.access.can('roles.e') ? '<button type="button" class="btn btn--primary" data-click="rol.edit:' + r.id + '">Editar rol</button>' : '') + '</div></div></div>'
    );
  }

  /** Consecuencia de activar (off = false) o desactivar un rol que tienen n usuarios. */
  function consecuencia(off, n) {
    if (!n) return off ? 'Ningún usuario tiene este rol. Podrás activarlo de nuevo cuando quieras.' : 'El rol volverá a estar disponible con sus permisos actuales.';
    const quien = n === 1 ? 'El usuario que tiene este rol ' : 'Los ' + n + ' usuarios que tienen este rol ';
    if (off) return quien + (n === 1 ? 'perderá' : 'perderán') + ' sus permisos hasta que lo actives de nuevo.';
    return quien + (n === 1 ? 'recuperará' : 'recuperarán') + ' sus permisos.';
  }

  /** Confirmación de activar o desactivar. */
  function dialog(s) {
    const r = buscar(s, s.rConfirm);
    if (!r) return '';
    const off = r.estado === 'Activo';
    const verbo = off ? 'Desactivar' : 'Activar';
    return App.ui.dialogo({
      key: 'rol-estado', tipo: off ? 'warning' : 'success', icon: off ? 'ban' : 'power', titulo: '¿' + verbo + ' este rol?',
      desc: '<strong>' + esc(r.nombre) + '</strong>', nota: consecuencia(off, usuariosDe(s, r)),
      no: ['Cancelar', 'rol.cerrar'], si: [verbo, 'rol.estado'],
    });
  }

  const foco = (id) => requestAnimationFrame(() => { const el = document.getElementById(id); if (el) el.focus(); });

  App.actions.register({
    'rol.ver': (ctx) => { store().set({ rVer: Number(ctx.arg) }); foco('rol-ver-close'); },
    'rol.askEstado': (ctx) => { store().set({ rConfirm: Number(ctx.arg) }); foco('rol-estado-dlg-no'); },
    'rol.cerrar': () => store().set({ rVer: null, rConfirm: null }),
    'rol.estado': () => {
      const s = store().get();
      const r = buscar(s, s.rConfirm);
      if (!r || r.sistema) return store().set({ rConfirm: null });
      const nuevo = r.estado === 'Activo' ? 'Inactivo' : 'Activo';
      store().set({ roles: s.roles.map((x) => (x === r ? Object.assign({}, r, { estado: nuevo }) : x)), rConfirm: null });
      App.feedback.show('success', 'Rol ' + r.nombre + (nuevo === 'Activo' ? ' activado' : ' desactivado'));
    },
  });

  App.roles = { render, detalle, dialog, buscar, contar, TOTAL, foco };
})();
