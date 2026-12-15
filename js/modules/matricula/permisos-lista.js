/**
 * Matrícula › Registro de permisos de matrícula: listado, filtros, paginación y eliminación.
 * En Angular: PermisosListaComponent (+ PermisosService con el arreglo de permisos).
 *
 * Estado: permisos, nextPermId, pTipo, pPeriodo, pSede, pSearch, pFiltOpen, delId, tabInd, pg.perm.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const store = () => App.ctx.store;
  const P = () => App.data.permisos;

  const TIPOS = [['Todos', 'Todos'], ['Empresa', 'Empresas'], ['Alumno', 'Alumnos']];

  function filtered(s) {
    const q = s.pSearch.trim().toLowerCase();
    return s.permisos.filter((p) =>
      (s.pTipo === 'Todos' || p.tipo === s.pTipo) &&
      (s.pPeriodo === 'Todos' || p.periodo === s.pPeriodo) &&
      (s.pSede === 'Todas' || p.sede === s.pSede) &&
      (!q || [p.numero, p.solCode, p.solName, p.programa, p.sede].join(' ').toLowerCase().includes(q))
    );
  }

  function filterPopover(s) {
    const has = s.pTipo !== 'Todos' || s.pPeriodo !== 'Todos' || s.pSede !== 'Todas' || !!s.pSearch;
    return (
      '<div class="popover-scrim" data-click="perm.closeFilt"></div>' +
      '<div class="filter-pop" role="dialog" aria-label="Filtros" data-key="perm-filt"><span class="filter-pop__title">Filtros</span>' +
      '<label class="field">Periodo' +
      App.PSelect.render({ id: 'perm-periodo', value: s.pPeriodo, options: App.PSelect.options('Todos=Todos', P().PERIODOS_M), height: 44, onChange: 'perm.set:pPeriodo' }) +
      '</label><label class="field">Sede' +
      App.PSelect.render({ id: 'perm-sede', value: s.pSede, options: App.PSelect.options('Todas=Todas', P().SEDES_M), height: 44, onChange: 'perm.set:pSede' }) +
      '</label><div class="filter-pop__foot">' +
      (has ? '<button type="button" class="link-btn" data-click="perm.clear">Limpiar filtros</button>' : '') +
      '<span class="filter-pop__fill"></span><button type="button" class="btn btn--primary btn--sm" data-click="perm.closeFilt">Aplicar</button></div></div>'
    );
  }

  function row(p) {
    const n = p.permisos.length;
    return (
      '<tr class="tbl__row tbl__row--hover" data-key="p-' + p.id + '">' +
      '<td class="perm-num-cell"><button type="button" class="perm-num" data-click="permForm.open" data-id="' + p.id + '">' +
      '<span class="perm-num__code">' + esc(p.numero) + '</span><span class="perm-num__date">' + esc(App.format.dates(p.fecha)) + '</span></button></td>' +
      '<td class="perm-sol-cell"><div class="stack stack--6"><span class="perm-sol__name">' + esc(p.solName) + '</span>' +
      '<span class="perm-sol__meta"><span class="' + App.cx('chip chip--tipo', p.tipo === 'Alumno' ? 'chip--alumno' : 'chip--empresa') + '">' + esc(p.tipo) + '</span>' +
      '<span class="perm-sol__code">' + esc(p.solCode) + '</span></span></div></td>' +
      '<td class="perm-prog-cell"><div class="stack"><span class="perm-prog__name">' + esc(p.programa) + '</span><span class="perm-prog__div">' + esc(p.division) + '</span></div></td>' +
      '<td class="perm-td-14">' + esc(p.periodo) + '</td>' +
      '<td class="perm-td-14 perm-td-pr12">' + esc(p.sede) + '</td>' +
      '<td class="perm-td-pr12"><div class="stack"><span class="perm-first">' + esc(n ? p.permisos[0].name : '—') + '</span>' +
      (n > 1 ? '<span class="perm-more">+' + (n - 1) + (n > 2 ? ' permisos más' : ' permiso más') + '</span>' : '') + '</div></td>' +
      '<td class="perm-actions-cell"><div class="row-actions">' +
      '<button type="button" class="icon-btn icon-btn--blue" title="Ver / editar" data-click="permForm.open" data-id="' + p.id + '">' + App.icon('edit', 17) + '</button>' +
      App.when(App.access.can('perm.eliminar'), '<button type="button" class="icon-btn icon-btn--red" title="Eliminar" data-click="perm.askDel" data-id="' + p.id + '">' + App.icon('trash', 17) + '</button>') +
      '</div></td></tr>'
    );
  }

  function deleteDialog(s) {
    const del = s.permisos.find((p) => p.id === s.delId);
    if (!del) return '';
    return (
      '<div class="backdrop" data-key="perm-del"><div class="danger-dialog" role="alertdialog" aria-modal="true" aria-labelledby="del-title" aria-describedby="del-desc">' +
      '<span class="danger-dialog__icon">' + App.icon('trashLg', 28, { sw: 1.9 }) + '</span>' +
      '<span id="del-title" class="danger-dialog__title">¿Eliminar este permiso?</span>' +
      '<span id="del-desc" class="danger-dialog__desc"><strong>' + esc(del.numero) + '</strong> · ' + esc(del.solName) + '</span>' +
      '<span class="danger-dialog__note" role="note">Esta acción es permanente y no podrás recuperar el registro.</span>' +
      '<div class="danger-dialog__actions"><button type="button" class="btn btn--secondary" data-click="perm.cancelDel">Cancelar</button>' +
      '<button type="button" class="btn btn--danger" data-click="perm.confirmDel">Sí, eliminar</button></div></div></div>'
    );
  }

  function render(s) {
    const list = filtered(s);
    const paged = App.Paginator.slice(s, 'perm', list, 'registros');
    const fCount = (s.pPeriodo !== 'Todos' ? 1 : 0) + (s.pSede !== 'Todas' ? 1 : 0);
    const fActive = s.pFiltOpen || fCount > 0;
    const ind = s.tabInd || { left: 0, width: 0 };
    return (
      '<div data-key="perm-list">' +
      App.ui.crumbs(['Inicio', 'Matrícula'], 'Registro de permisos') +
      App.ui.pageHead(
        'Registro de permisos de matrícula',
        'Permisos asignados a un alumno o empresa para habilitar el registro de su matrícula.',
        '<button type="button" class="btn btn--primary page-head__action" data-click="permForm.new">' + App.icon('plus', 16) + 'Nuevo permiso</button>'
      ) +
      '<div class="module-card perm-card"><div class="perm-toolbar">' +
      '<div class="type-tabs" role="tablist" aria-label="Tipo de solicitante" data-tabs="perm">' +
      TIPOS.map(([t, label]) => '<button type="button" role="tab" aria-selected="' + (s.pTipo === t) + '" class="' + App.cx('type-tabs__tab', s.pTipo === t && 'is-on') + '" data-click="perm.tipo:' + t + '">' + label + '</button>').join('') +
      '<span class="type-tabs__ind" aria-hidden="true" style="left:' + ind.left + 'px;width:' + ind.width + 'px"></span></div>' +
      '<div class="perm-tools"><div class="search perm-search"><span class="search__icon">' + App.icon('search', 17, { stroke: 'var(--color-gray-500)' }) + '</span>' +
      '<input class="search__input" value="' + esc(s.pSearch) + '" placeholder="Buscar por número, alumno, empresa..." aria-label="Buscar permisos" data-input="perm.set:pSearch"></div>' +
      '<button type="button" class="' + App.cx('filter-btn', fActive && 'is-active', s.pFiltOpen && 'is-open') + '" aria-label="Filtros" title="Filtros" aria-haspopup="dialog" aria-expanded="' + !!s.pFiltOpen + '" data-click="perm.toggleFilt">' +
      App.icon('filter', 18) + (fCount ? '<span class="filter-btn__count">' + fCount + '</span>' : '') + '</button>' +
      (s.pFiltOpen ? filterPopover(s) : '') +
      '</div></div>' +
      '<table class="tbl tbl--ancha perm-tbl"><thead><tr class="tbl__head">' +
      '<th class="th-pl" style="width:12%">NÚMERO</th><th style="width:24%">SOLICITANTE</th><th style="width:20%">PROGRAMA</th><th style="width:8%">PERIODO</th>' +
      '<th style="width:13%">SEDE</th><th style="width:15%">PERMISOS</th><th class="th-actions" style="width:8%">ACCIONES</th></tr></thead><tbody>' +
      paged.rows.map(row).join('') +
      '</tbody></table>' +
      (list.length ? '' : '<div class="empty-state">No hay permisos registrados con los filtros aplicados.</div>') +
      App.Paginator.render(paged.pager) +
      '</div></div>'
    );
  }

  /** Mide la pestaña activa para animar el indicador (equivale a ViewChild + AfterViewChecked). */
  function measureTabs() {
    const el = document.querySelector('[data-tabs="perm"]');
    if (!el) return;
    const a = el.querySelector('[role="tab"][aria-selected="true"]');
    if (!a) return;
    const v = { left: a.offsetLeft, width: a.offsetWidth };
    const c = store().get().tabInd;
    if (!c || c.left !== v.left || c.width !== v.width) store().set({ tabInd: v });
  }

  App.actions.register({
    'perm.set': (ctx) => store().set({ [ctx.arg]: ctx.value }),
    'perm.tipo': (ctx) => store().set({ pTipo: ctx.arg }),
    'perm.toggleFilt': () => store().set({ pFiltOpen: !store().get().pFiltOpen }),
    'perm.closeFilt': () => store().set({ pFiltOpen: false }),
    'perm.clear': () => store().set({ pTipo: 'Todos', pPeriodo: 'Todos', pSede: 'Todas', pSearch: '' }),
    'perm.askDel': (ctx) => store().set({ delId: Number(ctx.data.id) }),
    'perm.cancelDel': () => store().set({ delId: null }),
    'perm.confirmDel': () => {
      const s = store().get();
      const del = s.permisos.find((p) => p.id === s.delId);
      const num = del ? del.numero : '';
      store().set({ permisos: s.permisos.filter((p) => p.id !== s.delId), delId: null });
      App.feedback.show('success', 'Permiso eliminado', 'El permiso ' + num + ' se eliminó del registro.');
    },
  });

  App.permisosLista = { render, deleteDialog, measureTabs };
})();
