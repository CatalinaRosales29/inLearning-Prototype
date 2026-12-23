/**
 * Configuración › Auditoría: registro de solo lectura con selección múltiple, exportación y detalle.
 * En Angular: AuditoriaComponent + AuditoriaService.
 *
 * Estado: aMod, aFecha (YYYY-MM-DD del calendario o ''), aSearch = filtros · audSel = ids marcados (se conservan al filtrar y al cambiar de página), audMenu = menú Exportar abierto,
 *         audVer = id del registro en detalle | null, pg.aud.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const store = () => App.ctx.store;
  const REG = () => App.data.auditoria.REGISTROS;

  const SIN_FILTROS = { aMod: 'Todos', aFecha: '', aSearch: '' };
  const primeraPagina = (s) => ({ pg: Object.assign({}, s.pg, { aud: Object.assign({}, s.pg.aud, { page: 1 }) }) });

  function filtrados(s) {
    const q = App.format.norm(s.aSearch);
    return REG().filter((r) =>
      (s.aMod === 'Todos' || r.modulo.id === s.aMod) &&
      (!s.aFecha || r.fechaIso === s.aFecha) &&
      (!q || App.format.norm([r.usuario, r.accion, r.modulo.nombre, r.ip, r.detalle].join(' ')).includes(q))
    );
  }

  const pagina = (s) => App.Paginator.slice(s, 'aud', filtrados(s), 'registros');

  function exportar(s) {
    const n = s.audSel.length;
    const item = (formato, icon, label) => '<button type="button" role="menuitem" class="umenu__item" data-click="aud.exportar:' + formato + '">' + App.icon(icon, 17) + label + '</button>';
    return (
      '<div class="aud-exp page-head__action" data-keydown="aud.menuKey">' +
      '<button type="button" id="aud-exp" class="btn btn--medium btn--primary" aria-haspopup="menu" aria-expanded="' + !!s.audMenu + '" data-click="aud.menu"' + (n || filtrados(s).length ? '' : ' disabled') + '>' +
      App.icon('download', 16) + '<span>Exportar' + (n ? ' (' + n + ')' : '') + '</span>' + App.icon('chevDown', 14, { cls: 'aud-exp__chev' }) + '</button>' +
      (s.audMenu ? '<div class="aud-menu" role="menu" aria-labelledby="aud-exp">' + item('csv', 'grid-alt', 'Excel / CSV') + item('pdf', 'file-check', 'PDF') + '</div>' : '') +
      '</div>'
    );
  }

  /** Casilla del encabezado: marca la página visible; con selección parcial muestra un guion. */
  function maestra(s, rows) {
    const n = rows.filter((r) => s.audSel.includes(r.id)).length;
    const todas = n > 0 && n === rows.length;
    const parcial = n > 0 && !todas;
    return '<button type="button" class="ck-btn" role="checkbox" aria-checked="' + (parcial ? 'mixed' : todas) + '" aria-label="Seleccionar todos los registros de esta página" data-click="aud.pagina">' +
      (parcial ? '<span class="ck is-on aud-ck--mix" aria-hidden="true"></span>' : App.ui.ck(todas)) + '</button>';
  }

  function row(s, r) {
    const on = s.audSel.includes(r.id);
    return (
      '<tr class="' + App.cx('tbl__row tbl__row--hover', on && 'aud-on') + '" data-key="a-' + r.id + '">' +
      '<td class="tbl-ck">' + App.ui.ckBtn(on, { label: 'Seleccionar: ' + r.accion + ', ' + r.fecha + ' ' + r.hora, click: 'aud.sel:' + r.id }) + '</td>' +
      '<td class="usr-td aud-fecha">' + esc(r.fecha) + '</td>' +
      '<td class="usr-td aud-fecha">' + esc(r.hora) + '</td>' +
      '<td class="usr-td"><span class="usr-name__text">' + esc(r.usuario) + '</span></td>' +
      '<td class="usr-td">' + esc(r.accion) + '</td>' +
      '<td class="usr-td">' + App.ui.modulo(r.modulo) + '</td>' +
      '<td class="usr-td"><span class="aud-ip">' + esc(r.ip) + '</span></td>' +
      '<td class="usr-td usr-td--last"><div class="row-actions">' + App.ui.accion('ver', { nombre: r.accion + ', ' + r.fecha + ' ' + r.hora, click: 'aud.ver:' + r.id, attrs: ' id="aud-ver-' + r.id + '"' }) + '</div></td></tr>'
    );
  }

  const COLS = [['11%', 'FECHA'], ['11%', 'HORA'], ['15%', 'USUARIO'], ['22%', 'ACCIÓN'], ['17%', 'APLICATIVO'], ['12%', 'IP'], ['', 'DETALLE', 'usr-th--last th-acc']];

  function filtro(label, key, value, cls, options) {
    return '<label class="field usr-filter ' + cls + '">' + label +
      App.PSelect.render({ id: 'aud-' + key, value: value, options: options, height: 40, ariaLabel: label, onChange: 'aud.set:' + key }) + '</label>';
  }

  function barra(s) {
    const o = App.PSelect.options;
    return (
      '<div class="usr-toolbar"><div class="usr-filters">' +
      filtro('Módulo', 'aMod', s.aMod, 'usr-filter--app', o('Todos=Todos', App.data.auditoria.MODULOS, 'id', 'nombre')) +
      // Fecha: calendario nativo; el valor YYYY-MM-DD se compara con la fecha ISO de cada registro.
      '<label class="field usr-filter aud-filter--fecha">Fecha' +
      '<input type="date" id="aud-aFecha" class="aud-date" value="' + esc(s.aFecha) + '" aria-label="Filtrar por fecha" data-change="aud.set:aFecha"></label>' +
      '<button type="button" class="btn btn--medium btn--secondary" data-click="aud.limpiar">' + App.icon('Sync', 16) + 'Limpiar</button></div>' +
      '<div class="search usr-search"><span class="search__icon">' + App.icon('search', 17, { stroke: 'var(--color-gray-500)' }) + '</span>' +
      '<input class="search__input" value="' + esc(s.aSearch) + '" placeholder="Buscar registro..." aria-label="Buscar por usuario, acción, módulo o IP" data-input="aud.set:aSearch"></div></div>'
    );
  }

  function render(s) {
    const p = pagina(s);
    return (
      '<div class="aud" data-key="auditoria">' +
      App.ui.crumbs(['Inicio', 'Configuración'], 'Auditoría') +
      App.ui.pageHead('Auditoría', 'Registro de accesos y cambios realizados en la plataforma.', exportar(s)) +
      '<div class="module-card usr-card">' + barra(s) + '<div class="tbl-scroll"><table class="tbl tbl--ancha"><thead><tr class="tbl__head"><th class="tbl-ck">' + maestra(s, p.rows) + '</th>' +
      COLS.map((c) => '<th class="' + (c[2] || '') + '"' + (c[0] ? ' style="width:' + c[0] + '"' : '') + '>' + c[1] + '</th>').join('') +
      '</tr></thead><tbody>' + p.rows.map((r) => row(s, r)).join('') + '</tbody></table></div>' +
      (p.rows.length ? '' : '<div class="empty-state">No se encontraron registros con los filtros aplicados.</div>') +
      App.Paginator.render(p.pager) +
      '</div></div>'
    );
  }

  /** Modal «Detalle del registro». */
  function detalle(s) {
    const r = REG().find((x) => x.id === s.audVer);
    if (!r) return '';
    const dato = (k, v) => '<div class="confirm__row"><dt>' + k + '</dt><dd>' + v + '</dd></div>';
    return (
      '<div class="backdrop" data-key="aud-ver"><div class="modal rol-modal" role="dialog" aria-modal="true" aria-labelledby="aud-ver-title">' +
      '<div class="modal__head"><span id="aud-ver-title" class="modal__title">Detalle del registro</span>' +
      '<button type="button" id="aud-ver-close" class="close-btn close-btn--small" title="Cerrar" aria-label="Cerrar" data-click="aud.cerrar">' + App.icon('close', 18) + '</button></div>' +
      '<div class="rol-modal__body"><dl class="confirm__summary">' +
      dato('Fecha', esc(r.fecha)) + dato('Hora', esc(r.hora)) + dato('Usuario', esc(r.usuario)) + dato('Acción', esc(r.accion)) +
      dato('Módulo', App.ui.modulo(r.modulo)) + dato('IP', '<span class="aud-ip">' + esc(r.ip) + '</span>') + dato('Descripción', esc(r.detalle)) +
      '</dl>' +
      (r.cambios.length
        ? '<section><h3 class="rol-sec__title">Cambios realizados</h3>' + r.cambios.map((c) =>
          '<div class="rol-sec__row"><span>' + esc(c[0]) + '</span><span class="aud-cambio"><span class="aud-cambio__antes">' + esc(c[1]) + '</span>' +
          App.icon('arrowRight', 14) + '<strong>' + esc(c[2]) + '</strong></span></div>').join('') + '</section>'
        : '') +
      '</div><div class="modal__foot aud-foot"><button type="button" class="btn btn--medium btn--secondary" data-click="aud.cerrar">Cerrar</button></div></div></div>'
    );
  }

  const foco = (id) => App.roles.foco(id);

  function cerrarMenu() {
    store().set({ audMenu: false });
    foco('aud-exp');
  }

  function cerrar() {
    const id = store().get().audVer;
    if (!id) return;
    store().set({ audVer: null });
    foco('aud-ver-' + id);
  }

  App.actions.register({
    'aud.set': (ctx) => store().set((s) => Object.assign({ [ctx.arg]: ctx.value }, primeraPagina(s))),
    'aud.limpiar': () => store().set((s) => Object.assign({}, SIN_FILTROS, primeraPagina(s))),
    'aud.sel': (ctx) => store().set((s) => {
      const id = Number(ctx.arg);
      return { audSel: s.audSel.includes(id) ? s.audSel.filter((x) => x !== id) : s.audSel.concat(id) };
    }),
    'aud.pagina': () => store().set((s) => {
      const ids = pagina(s).rows.map((r) => r.id);
      const otros = s.audSel.filter((id) => !ids.includes(id));
      return { audSel: ids.every((id) => s.audSel.includes(id)) ? otros : otros.concat(ids) };
    }),
    'aud.menu': () => store().set((s) => ({ audMenu: !s.audMenu })),
    'aud.menuKey': (ctx) => {
      const abierto = store().get().audMenu;
      if (!abierto) return;
      if (ctx.ev.key === 'Escape') return cerrarMenu();
      const d = { ArrowDown: 1, ArrowUp: -1 }[ctx.ev.key];
      if (!d) return;
      ctx.ev.preventDefault();
      const items = Array.from(document.querySelectorAll('.aud-menu .umenu__item'));
      const i = items.indexOf(document.activeElement);
      items[i < 0 ? (d > 0 ? 0 : items.length - 1) : (i + d + items.length) % items.length].focus();
    },
    // Con filas marcadas se exportan solo esas; sin selección, todo lo que muestran los filtros.
    'aud.exportar': (ctx) => {
      const s = store().get();
      const sel = s.audSel;
      const rows = sel.length ? REG().filter((r) => sel.includes(r.id)) : filtrados(s);
      App.auditoriaExport[ctx.arg](rows);
      cerrarMenu();
      App.feedback.show('success', 'Exportación completada: ' +
        (!sel.length ? 'se descargaron los registros de auditoría correctamente'
          : sel.length === 1 ? 'se descargó 1 registro de auditoría correctamente'
            : 'se descargaron ' + sel.length + ' registros de auditoría correctamente'));
    },
    'aud.ver': (ctx) => { store().set({ audVer: Number(ctx.arg) }); foco('aud-ver-close'); },
    'aud.cerrar': cerrar,
  });

  // Clic fuera: cierra el menú (en captura, antes de que la acción vuelva a pintar).
  document.addEventListener('click', (e) => {
    if (store().get().audMenu && !e.target.closest('.aud-exp')) store().set({ audMenu: false });
  }, true);

  App.auditoria = { render, detalle, cerrar };
})();
