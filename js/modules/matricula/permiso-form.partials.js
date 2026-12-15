/**
 * Piezas visuales compartidas por las variantes del formulario de permisos.
 * En Angular serían subcomponentes: <app-solicitante-picker>, <app-datos-academicos>,
 * <app-permisos-catalogo>, <app-permisos-agregados>, <app-form-section>, etc.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const P = () => App.data.permisos;

  const req = '<span class="req"> *</span>';
  const fieldError = (msg) => (msg ? '<span class="field-error">' + esc(msg) + '</span>' : '');

  /** Icono de alerta + mensaje de error del pie. */
  function footError(msg) {
    return '<span class="pf-err-msg">' + App.icon('errCircle', 16, { sw: 2 }) + esc(msg) + '</span>';
  }

  /* ------------------------- Solicitante --------------------------- */
  function selectedCard(v) {
    return (
      '<div class="sol-card"><span class="sol-card__avatar">' + esc(v.solInitials) + '</span>' +
      '<span class="sol-card__text"><span class="sol-card__name">' + esc(v.d.sol.name) + '</span>' +
      '<span class="sol-card__code">' + esc(v.solCodeLabel) + '</span><span class="sol-card__extra">' + esc(v.solExtra) + '</span></span>' +
      '<button type="button" class="btn btn--field btn--sm sol-card__change" data-click="permForm.clearSol">Cambiar</button></div>'
    );
  }

  function searchInput(v, opts) {
    const o = opts || {};
    return (
      '<div class="search"><span class="search__icon">' + App.icon('search', 17, { stroke: 'var(--color-gray-500)' }) + '</span>' +
      '<input' + App.attr('id', o.id) + ' class="' + App.cx('search__input search__input--44', o.error && 'is-error') + '" value="' + esc(v.wq) + '" placeholder="' + esc(v.solPh) + '" data-input="permForm.q" autocomplete="off"></div>'
    );
  }

  /** Lista simple de resultados (variantes de página y secciones). */
  function resultList(v) {
    return (
      '<div class="sol-list">' +
      v.solResults.map((r) =>
        '<button type="button" class="sol-row" data-key="r-' + r.code + '" data-click="permForm.pick" data-code="' + r.code + '">' +
        '<span class="sol-row__avatar">' + esc(r.initials) + '</span>' +
        '<span class="sol-row__text"><span class="sol-row__name">' + esc(r.name) + '</span><span class="sol-row__sub">' + esc(r.sub) + '</span></span>' +
        '<span class="sol-row__pick">Seleccionar</span></button>'
      ).join('') +
      (v.noResults ? '<div class="sol-empty">Sin coincidencias para “' + esc(v.wq) + '”.</div>' : '') +
      '</div>'
    );
  }

  /* ------------------------ Datos académicos ----------------------- */
  /**
   * order: claves en el orden del diseño; o.sections = true aplica bloqueo/bordes de error.
   */
  function acadFields(v, order, o) {
    const sec = !!(o && o.sections);
    const data = P();
    const F = {
      sede: { label: 'Sede', opts: data.SEDES_M, ph: 'Selecciona una sede', action: 'permForm.field:sede', dis: sec && v.locked },
      periodo: { label: 'Periodo', opts: data.PERIODOS_M, ph: 'Selecciona un periodo', action: 'permForm.field:periodo', dis: sec && v.locked },
      division: { label: 'División', opts: Object.keys(data.DIVISIONES), ph: 'Selecciona una división', action: 'permForm.division', dis: sec && v.locked },
      programa: { label: 'Programa', opts: v.programas, ph: v.progPh, action: 'permForm.field:programa', dis: sec ? v.progDis : !v.d.division },
    };
    return order.map((k) => {
      const f = F[k];
      return (
        '<label class="field"><span>' + f.label + req + '</span>' +
        App.PSelect.render({
          id: 'pf-' + k, value: v.d[k], options: App.PSelect.options('', f.opts), placeholder: f.ph, height: 44,
          disabled: f.dis, borderColor: sec && v.fe[k] ? 'var(--color-error-main)' : null, onChange: f.action,
        }) +
        fieldError(v.fe[k]) + '</label>'
      );
    }).join('');
  }

  function prefill(v, short) {
    if (!v.showPrefill) return '';
    return short
      ? '<div class="prefill prefill--sm">Datos precargados desde la ficha del alumno. Puedes modificarlos.</div>'
      : '<div class="prefill">Datos precargados desde la ficha del alumno. Puedes modificarlos si la matrícula se registrará en otra sede o programa.</div>';
  }

  /* ---------------------------- Permisos --------------------------- */
  function catalog(v) {
    return (
      '<div class="stack-10"><div class="row-between"><span class="label-13">Permisos disponibles' + req + '</span>' +
      '<span class="muted-13">' + esc(v.permSelLabel) + '</span></div><div class="cat-grid">' +
      v.catCards.map((c) =>
        '<button type="button" class="' + App.cx('cat-card', c.sel && 'is-on') + '" data-key="c-' + c.code + '" data-click="permForm.togglePerm:' + c.code + '">' +
        '<span class="cat-card__box">' + (c.sel ? App.icon('check', 12, { stroke: 'var(--color-white)', sw: 3 }) : '') + '</span>' +
        '<span class="cat-card__text"><span class="cat-card__name">' + esc(c.name) + '</span><span class="cat-card__desc">' + esc(c.desc) + '</span>' +
        '<span class="cat-card__code">' + c.code + '</span></span></button>'
      ).join('') +
      '</div></div>' + fieldError(v.fe.perms)
    );
  }

  function obsTextarea(v, o) {
    const sec = !!(o && o.sections);
    return (
      '<label class="field">' + (sec ? '<span>Observación <span class="opt">(opcional)</span></span>' : 'Observación (opcional)') +
      '<textarea class="textarea" rows="3" placeholder="Motivo o detalle del permiso..." data-input="permForm.field:obs"' + (sec && v.locked ? ' disabled' : '') + '>' + esc(v.d.obs) + '</textarea></label>'
    );
  }

  function addedTable(v) {
    return (
      '<div class="added"><table class="added__tbl"><thead><tr><th class="added__code">CÓDIGO</th><th>NOMBRE</th><th>USUARIO CREACIÓN</th><th class="added__act"></th></tr></thead><tbody>' +
      v.addedPerms.map((r) =>
        '<tr data-key="a-' + r.code + '"><td class="added__td-code">' + r.code + '</td><td class="added__td-name">' + esc(r.name) + '</td><td class="added__td-user">' + esc(r.user) + '</td>' +
        '<td class="added__td-act"><button type="button" class="icon-btn icon-btn--sm icon-btn--red" title="Quitar permiso" data-click="permForm.remove:' + r.code + '">' + App.icon('close', 15) + '</button></td></tr>'
      ).join('') +
      '</tbody></table>' + (v.np ? '' : '<div class="added__empty">Aún no agregaste permisos.</div>') + '</div>'
    );
  }

  /* ------------------------ Secciones (cards) ---------------------- */
  const lockNote =
    '<div class="lock-note">' + App.icon('lockSm', 15) + 'Selecciona primero al alumno o empresa para habilitar esta sección.</div>';

  function badge(sh, n) {
    const ic = sh.badge === 'done' ? App.icon('check', 12, { stroke: 'var(--color-white)', sw: 3 }) : sh.badge === 'err' ? App.icon('exclam', 14, { stroke: 'var(--color-white)', sw: 3 }) : n;
    return '<span class="sec-badge sec-badge--' + sh.badge + '">' + ic + '</span>';
  }

  function sectionCard(key, n, title, sh, body, collapsible) {
    const pill = '<span class="sec-pill sec-pill--' + sh.pill + '">' + esc(sh.status) + '</span>';
    const head = collapsible
      ? '<button type="button" class="' + App.cx('sec-head sec-head--btn', !sh.open && 'is-closed') + '" data-click="permForm.toggleSection:' + key + '">' + badge(sh, n) +
        '<span class="sec-titles"><span class="sec-title">' + title + '</span><span class="sec-sub">' + esc(sh.sub) + '</span></span>' + pill +
        App.icon('chevDown', 18, { stroke: 'var(--color-gray-600)', sw: 1.8, cls: App.cx('sec-chev', sh.open && 'is-open') }) + '</button>'
      : '<div class="sec-head">' + badge(sh, n) + '<span class="sec-title sec-title--fill">' + title + '</span>' + pill + '</div>';
    return (
      '<div class="' + App.cx('sec-card', sh.err && 'is-err') + '" data-key="sec-' + key + '">' + head +
      (!collapsible || sh.open ? body : '') + '</div>'
    );
  }

  function sections(v, collapsible) {
    const lock = App.cx('lockable', v.locked && 'is-locked');
    const tipo = v.tipoOpts.map((o) =>
      '<button type="button" class="' + App.cx('tipo-pill', o.on && 'is-on') + '" data-click="permForm.tipo:' + o.label + '">' + App.ui.radio(o.on, 'radio--gray') + o.label + '</button>'
    ).join('');

    const solBody =
      '<div class="sec-body sec-body--18"><div class="stack-10"><span class="label-13">Tipo de solicitante' + req + '</span><div class="tipo-pills">' + tipo + '</div></div>' +
      '<div class="stack-8"><span class="label-13">' + esc(v.solLabel) + req + '</span>' +
      (v.d.sol ? selectedCard(v) : searchInput(v, { error: !!v.fe.sol }) + resultList(v)) +
      fieldError(v.fe.sol) + '</div></div>';

    const acadBody =
      '<div class="sec-body">' + (v.locked ? lockNote : '') + prefill(v, true) +
      '<div class="grid-2 ' + lock + '">' + acadFields(v, ['division', 'programa', 'periodo', 'sede'], { sections: true }) + '</div></div>';

    const permsBody =
      '<div class="sec-body">' + (v.locked ? lockNote : '') +
      '<div class="stack-14 ' + lock + '"><div class="stack-8"><span class="label-13">Agregar permiso' + req + '</span><div class="add-row"><div class="add-row__select">' +
      App.PSelect.render({
        id: 'pf-add', value: v.w.addSel || '', options: v.availPerms, placeholder: 'Selecciona un permiso...', height: 44,
        disabled: v.locked, borderColor: v.fe.perms ? 'var(--color-error-main)' : null, onChange: 'permForm.addSel',
      }) +
      '</div><button type="button" class="' + App.cx('btn btn--accent btn--lg', !v.w.addSel && 'is-faded') + '" data-click="permForm.add"' + (v.w.addSel ? '' : ' disabled') + '>' + App.icon('plus', 15) + 'Agregar</button></div>' +
      fieldError(v.fe.perms) + '</div>' + addedTable(v) + '</div></div>';

    const obsBody = '<div class="sec-body sec-body--plain ' + lock + '">' + obsTextarea(v, { sections: true }) + '</div>';

    return (
      '<div class="sec-stack">' +
      sectionCard('sol', 1, 'Solicitante', v.sh.sol, solBody, collapsible) +
      sectionCard('acad', 2, 'Datos académicos', v.sh.acad, acadBody, collapsible) +
      sectionCard('perms', 3, 'Permisos', v.sh.perms, permsBody, collapsible) +
      sectionCard('obs', 4, 'Observación', v.sh.obs, obsBody, collapsible) +
      '</div>'
    );
  }

  /** Pie de las variantes con secciones (drawer y modal único). */
  function sectionsFoot(v) {
    return (
      '<div class="pf-foot">' +
      (v.hasSecErr ? footError('Revisa los campos marcados en rojo.') : '<span class="muted-13">' + esc(v.sfSummary) + '</span>') +
      '<div class="pf-fill"></div><button type="button" class="btn btn--ghost" data-click="permForm.cancel">Cancelar</button>' +
      '<button type="button" class="btn btn--primary btn--px20" data-click="permForm.secSave">' + v.saveLabel + '</button></div>'
    );
  }

  /** Cabecera de drawer / modal único: título + N.º · Fecha · Registrado por. */
  function metaHead(v) {
    return (
      '<div class="pf-head"><div class="pf-head__text"><span class="pf-head__title">' + esc(v.title) + '</span>' +
      '<span class="modal__sub">N.º <strong>' + esc(v.numero) + '</strong> · Fecha <strong>' + esc(v.fecha) + '</strong> · Registrado por <strong>' + esc(v.user) + '</strong></span></div>' +
      '<button type="button" class="close-btn" title="Cerrar" data-click="permForm.cancel">' + App.icon('close', 18) + '</button></div>'
    );
  }

  App.permisoForm = Object.assign(App.permisoForm || {}, {
    parts: { req, fieldError, footError, selectedCard, searchInput, resultList, acadFields, prefill, catalog, obsTextarea, sections, sectionsFoot, metaHead },
  });
})();
