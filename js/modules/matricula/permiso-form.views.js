/**
 * Las 5 variantes del formulario de permisos (elegibles en Configuración › Formularios):
 *   asistente        -> modal con pasos horizontales          (overlay)
 *   pagina           -> página completa con secciones + resumen (contenido)
 *   drawer           -> panel lateral al 60%                   (overlay)
 *   modalUnico       -> modal amplio con secciones plegables    (overlay)
 *   asistentePagina  -> asistente de 4 pasos en página completa (contenido)
 * En Angular: un componente por variante que reutiliza los subcomponentes de partials.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const F = () => App.permisoForm;
  const parts = () => App.permisoForm.parts;

  function crumbs(v) {
    return App.ui.crumbs(['Inicio', 'Matrícula', { label: 'Registro de Permisos de Matrícula', click: 'permForm.goList' }], v.crumb);
  }

  /* ================================================================ */
  /* Asistente en página completa                                      */
  /* ================================================================ */
  function stepColumn(v) {
    return (
      '<div class="wp-steps">' +
      v.steps.map((st) => {
        const ic = st.done ? App.icon('check', 12, { stroke: 'var(--color-white)', sw: 3 }) : st.isErr ? App.icon('exclam', 14, { stroke: 'var(--color-white)', sw: 3 }) : st.n;
        return (
          '<button type="button" class="' + App.cx('wp-step', 'is-' + st.st, st.reach && 'is-reach') + '" data-click="permForm.step:' + st.n + '">' +
          (st.n < 4 ? '<span class="wp-step__line"></span>' : '') +
          '<span class="wp-step__dot">' + ic + '</span>' +
          '<span class="wp-step__text"><span class="wp-step__title">' + st.title + '</span><span class="wp-step__sub">' + esc(st.sub) + '</span></span></button>'
        );
      }).join('') +
      '</div>'
    );
  }

  function pageStep1(v) {
    const p = parts();
    return (
      '<div class="stack-10"><span class="label-13">Tipo de solicitante</span><div class="grid-2 grid-2--12">' +
      v.tipoOpts.map((o) =>
        '<button type="button" class="' + App.cx('tipo-card', o.on && 'is-on') + '" data-click="permForm.tipo:' + o.label + '">' + App.ui.radio(o.on, 'radio--gray') +
        '<span class="tipo-card__text"><span class="tipo-card__label">' + o.label + '</span><span class="tipo-card__desc">' + esc(o.desc) + '</span></span></button>'
      ).join('') +
      '</div></div>' +
      '<div class="stack-10"><span class="label-13">' + esc(v.solLabel) + p.req + '</span>' +
      (v.d.sol ? p.selectedCard(v) : p.searchInput(v) + p.fieldError(v.fe.sol) + p.resultList(v)) +
      '</div>'
    );
  }

  function pageStep4(v) {
    const item = (f) => '<div class="rv-item"><span class="rv-item__label">' + esc(f.label) + '</span><span class="rv-item__value">' + esc(f.value) + '</span></div>';
    const head = (label, step) => '<div class="row-between"><span class="rv-label">' + label + '</span><button type="button" class="link-btn" data-click="permForm.step:' + step + '">Editar</button></div>';
    return (
      '<div class="stack-10">' + head('SOLICITANTE', 1) + '<div class="rv-box rv-box--sol">' + v.reviewSol.map(item).join('') + '</div></div>' +
      '<div class="stack-10">' + head('DATOS ACADÉMICOS', 2) + '<div class="rv-box rv-box--2">' + v.reviewAcad.map(item).join('') + '</div></div>' +
      '<div class="stack-10">' + head('PERMISOS (' + v.np + ')', 3) +
      '<div class="rv-tbl"><div class="tbl-scroll"><table><thead><tr><th class="rv-tbl__code">CÓDIGO</th><th>NOMBRE</th><th class="rv-tbl__user">USUARIO CREACIÓN</th></tr></thead><tbody>' +
      v.addedPerms.map((r) => '<tr><td class="rv-tbl__td-code">' + r.code + '</td><td class="rv-tbl__td-name">' + esc(r.name) + '</td><td class="rv-tbl__td-user">' + esc(r.user) + '</td></tr>').join('') +
      '</tbody></table></div></div>' +
      '<div class="rv-obs"><span class="rv-item__label">Observación</span><span class="rv-obs__value">' + esc(v.reviewObs) + '</span></div></div>' +
      '<div class="rv-audit"><div class="rv-item"><span class="rv-item__label">Creado por</span><span class="rv-audit__value">' + esc(v.auditCreado) + '</span></div>' +
      '<div class="rv-item"><span class="rv-item__label">Actualizado por</span><span class="rv-audit__value">' + esc(v.auditAct) + '</span></div></div>'
    );
  }

  function wizardFoot(v, o) {
    const p = parts();
    const modal = !!(o && o.modal);
    const dis = modal && v.w.step === 1 && !v.d.sol;
    return (
      '<div class="' + App.cx('pf-foot', !modal && 'pf-foot--sticky') + '">' +
      (v.w.err ? p.footError(v.w.err) : '') +
      '<div class="pf-fill"></div><button type="button" class="btn btn--medium btn--ghost" data-click="permForm.cancel">Cancelar</button>' +
      (v.w.step > 1 ? '<button type="button" class="btn btn--medium btn--field" data-click="permForm.back">Atrás</button>' : '') +
      '<button type="button" class="' + App.cx('btn btn--medium btn--primary btn--px20', dis && 'is-blocked') + '" data-click="permForm.next"' + (dis ? ' disabled aria-disabled="true"' : '') + '>' +
      // En el diseño el asistente en modal rotula siempre «Registrar permiso».
      (modal ? 'Registrar permiso' : v.primaryLabel) + '</button></div>'
    );
  }

  function renderAsistentePagina(v) {
    const p = parts();
    const step = v.w.step;
    let body = '';
    if (step === 1) body = pageStep1(v);
    else if (step === 2) body = p.prefill(v) + '<div class="grid-2 grid-2--form">' + p.acadFields(v, ['sede', 'periodo', 'division', 'programa']) + '</div>';
    else if (step === 3) body = p.catalog(v) + p.obsTextarea(v);
    else body = pageStep4(v);
    return (
      '<div data-key="perm-wizard-page">' + crumbs(v) +
      '<div class="page-head page-head--row page-head--wrap"><div class="page-head__text"><h1 class="page-title">' + esc(v.title) + '</h1>' +
      '<p class="page-desc">Completa los pasos para asignar los permisos que habilitan la matrícula.</p></div>' +
      '<div class="reg-meta"><div class="reg-meta__cell"><span class="reg-meta__label">N.º de registro</span><span class="reg-meta__value">' + esc(v.numero) + '</span></div>' +
      '<div class="reg-meta__cell"><span class="reg-meta__label">Fecha de registro</span><span class="reg-meta__value">' + esc(v.fecha) + '</span></div>' +
      '<div class="reg-meta__cell"><span class="reg-meta__label">Registrado por</span><span class="reg-meta__value">' + esc(v.user) + '</span></div></div></div>' +
      '<div class="wp-grid">' + stepColumn(v) +
      '<div class="module-card module-card--clip"><div class="wp-card__head"><span class="wp-card__kicker">PASO ' + step + ' DE 4</span>' +
      '<span class="wp-card__title">' + v.meta[step - 1][0] + '</span><span class="wp-card__desc">' + v.meta[step - 1][1] + '</span></div>' +
      '<div class="wp-body">' + body + '</div>' + wizardFoot(v) + '</div></div></div>'
    );
  }

  /* ================================================================ */
  /* Página completa con secciones                                     */
  /* ================================================================ */
  function renderPagina(v) {
    const p = parts();
    return (
      '<div data-key="perm-sections-page">' + crumbs(v) +
      '<div class="page-head"><h1 class="page-title">' + esc(v.title) + '</h1>' +
      '<p class="page-desc">Completa las secciones y graba el registro. Los campos con <span class="req">*</span> son obligatorios.</p></div>' +
      '<div class="sp-grid">' + p.sections(v, false) +
      '<div class="sum"><div class="sum__body"><span class="rv-label">RESUMEN DEL REGISTRO</span>' +
      '<div class="sum__rows"><div class="sum__row"><span class="sum__k">N.º de registro</span><span class="sum__v">' + esc(v.numero) + '</span></div>' +
      '<div class="sum__row"><span class="sum__k">Fecha</span><span class="sum__v">' + esc(v.fecha) + '</span></div>' +
      '<div class="sum__row"><span class="sum__k">Registrado por</span><span class="sum__v">' + esc(v.user) + '</span></div></div>' +
      '<div class="sum__rule"></div>' +
      '<div class="sum__block"><span class="sum__label">Solicitante</span><span class="sum__strong">' + esc(v.sumSol) + '</span><span class="sum__sub">' + esc(v.sumSolSub) + '</span></div>' +
      '<div class="sum__block"><span class="sum__label">Programa y periodo</span><span class="sum__text">' + esc(v.sumProg) + '</span></div>' +
      '<div class="stack-8"><span class="sum__label">Permisos agregados (' + v.np + ')</span><div class="sum__perms">' +
      v.addedPerms.map((r) => '<span class="sum__perm"><span class="sum__dot"></span>' + esc(r.name) + '</span>').join('') +
      (v.np ? '' : '<span class="sum__none">Ninguno todavía.</span>') + '</div></div></div>' +
      '<div class="sum__foot">' + (v.hasSecErr ? p.footError('Revisa los campos marcados en rojo.') : '') +
      '<button type="button" class="btn btn--primary btn--large sum__save" data-click="permForm.secSave">' + v.saveLabel + '</button>' +
      '<button type="button" class="btn btn--medium btn--ghost" data-click="permForm.cancel">Cancelar</button></div></div>' +
      '</div></div>'
    );
  }

  /* ================================================================ */
  /* Asistente en modal                                                */
  /* ================================================================ */
  function modalSteps(v) {
    return (
      '<div class="pfm-steps" role="list" aria-label="Pasos del formulario">' +
      v.steps.map((st) => {
        const ic = st.done ? App.icon('checkAlt', 13, { sw: 3 }) : st.isErr ? App.icon('exclamSm', 12, { sw: 3.2 }) : st.n;
        return (
          '<div class="pfm-step" role="listitem">' +
          (st.n < 4 ? '<span class="pfm-step__track" aria-hidden="true"><span class="pfm-step__fill" style="width:' + (st.done ? '100%' : '0%') + '"></span></span>' : '') +
          '<button type="button" class="' + App.cx('pfm-step__btn', 'is-' + st.st, st.cur && 'is-current', st.reach && 'is-reach') + '"' + (st.cur ? ' aria-current="step"' : '') +
          ' aria-label="Paso ' + st.n + ': ' + st.title + ' (' + esc(st.status) + ')" data-click="permForm.step:' + st.n + '">' +
          '<span class="pfm-step__dot">' + ic + '</span><span class="pfm-step__title">' + st.title + '</span></button></div>'
        );
      }).join('') +
      '</div>'
    );
  }

  function modalStep1(v) {
    const p = parts();
    return (
      '<div class="pfm-s1"><div class="tipo-seg" role="radiogroup" aria-label="Tipo de solicitante">' +
      v.tipoOpts.map((o) => '<button type="button" role="radio" aria-checked="' + o.on + '" class="' + App.cx('tipo-seg__btn', o.on && 'is-on') + '" data-click="permForm.tipo:' + o.label + '">' + o.label + '</button>').join('') +
      '</div><div class="stack-8 no-shrink"><label for="sol-search" class="label-13">' + esc(v.solSearchLabel) + '</label>' + p.searchInput(v, { id: 'sol-search' }) + '</div>' +
      '<div class="' + App.cx('pick-box', !v.d.sol && v.w.err && v.w.step === 1 && 'is-err') + '">' +
      '<div class="pick-box__head"><span class="pick-box__title">' + esc(v.solPickTitle) + p.req + '</span>' +
      '<span class="' + App.cx('pick-box__status', v.d.sol && 'is-sel') + '">' + esc(v.solPickStatus) + '</span></div>' +
      '<div class="pick-box__list" role="listbox" aria-label="' + esc(v.solPickTitle) + '">' +
      v.solResults.map((r) =>
        '<div class="' + App.cx('pick-row', r.sel && 'is-sel') + '" role="option" aria-selected="' + r.sel + '" data-key="pr-' + r.code + '" data-click="permForm.pick" data-code="' + r.code + '">' +
        '<span class="pick-row__radio">' + (r.sel ? App.icon('checkAlt', 12, { stroke: 'var(--color-white)', sw: 3.2 }) : '') + '</span>' +
        '<div class="pick-row__text"><span class="pick-row__name">' + esc(r.name) + '</span><span class="pick-row__meta">' +
        '<span class="pick-row__code">' + esc(r.codeLabel) + '</span><span class="pick-row__sep"></span><span class="pick-row__info">' + esc(r.info) + '</span></span></div>' +
        (r.sel ? '<span class="pick-row__selected">Seleccionado</span>' : '<span class="pick-row__btn">Seleccionar</span>') + '</div>'
      ).join('') +
      (v.noResults ? '<div class="sol-empty sol-empty--28">Sin coincidencias para “' + esc(v.wq) + '”.</div>' : '') +
      '</div></div>' + p.fieldError(v.fe.sol) + '</div>'
    );
  }

  function modalStep4(v) {
    const item = (f) => '<div class="rvm-item"><span class="rv-item__label">' + esc(f.label) + '</span><span class="rvm-item__value">' + esc(f.value) + '</span></div>';
    const head = (label, step) => '<div class="row-between"><span class="rvm-title">' + label + '</span><button type="button" class="link-btn rvm-edit" data-click="permForm.step:' + step + '">Editar</button></div>';
    return (
      '<div class="rvm">' +
      '<section class="rvm-sec">' + head('Solicitante', 1) + '<div class="rvm-grid">' + v.reviewSol.map(item).join('') + '</div></section>' +
      '<section class="rvm-sec">' + head('Datos académicos', 2) + '<div class="rvm-grid">' + v.reviewAcad.map(item).join('') + '</div></section>' +
      '<section class="rvm-sec rvm-sec--12">' + head('Permisos (' + v.np + ')', 3) +
      '<div class="rvm-perms"><div class="rvm-perms__head"><span>Código</span><span>Nombre</span><span class="rvm-perms__right">Usuario creación</span></div>' +
      v.addedPerms.map((r) => '<div class="rvm-perms__row"><span class="rvm-perms__code">' + r.code + '</span><span class="rvm-perms__name">' + esc(r.name) + '</span><span class="rvm-perms__user">' + esc(r.user) + '</span></div>').join('') +
      '</div><div class="rvm-item"><span class="rv-item__label">Observación</span><span class="rvm-obs">' + esc(v.reviewObs) + '</span></div></section>' +
      '<section class="rvm-audit"><div class="rvm-item"><span class="rv-item__label">Creado por</span><span class="rv-audit__value">' + esc(v.auditCreado) + '</span></div>' +
      '<div class="rvm-item"><span class="rv-item__label">Actualizado por</span><span class="rv-audit__value">' + esc(v.auditAct) + '</span></div></section></div>'
    );
  }

  function renderAsistenteModal(v) {
    const p = parts();
    const step = v.w.step;
    let body = '';
    if (step !== 1) body += '<div class="step-head"><span class="step-head__title">' + v.meta[step - 1][0] + '</span><span class="step-head__desc">' + v.meta[step - 1][1] + '</span></div>';
    if (step === 1) body += modalStep1(v);
    else if (step === 2) body += p.prefill(v) + '<div class="grid-1">' + p.acadFields(v, ['sede', 'periodo', 'division', 'programa']) + '</div>';
    else if (step === 3) body += p.catalog(v) + p.obsTextarea(v);
    else body += modalStep4(v);
    return (
      '<div class="backdrop backdrop--90" data-key="perm-modal"><div class="modal modal--tall pfm">' +
      '<div class="pfm__head"><div class="pfm__head-text"><span class="pfm__title">' + esc(v.title) + '</span>' +
      '<span class="pfm__desc">Registra los permisos que habilitan la matrícula de un alumno o de los colaboradores de una empresa.</span></div>' +
      '<button type="button" class="close-btn" aria-label="Cerrar" data-click="permForm.cancel">' + App.icon('close', 18) + '</button></div>' +
      modalSteps(v) +
      '<div class="pfm__main"><div class="pfm__body">' + body + '</div>' + wizardFoot(v, { modal: true }) + '</div>' +
      '</div></div>'
    );
  }

  /* ================================================================ */
  /* Panel lateral y modal único                                       */
  /* ================================================================ */
  function renderDrawer(v) {
    const p = parts();
    return (
      '<div class="drawer" data-key="perm-drawer"><div class="drawer__scrim"></div><div class="drawer__panel">' +
      p.metaHead(v) + '<div class="pf-scroll">' + p.sections(v, false) + '</div>' + p.sectionsFoot(v) + '</div></div>'
    );
  }

  function renderModalUnico(v) {
    const p = parts();
    return (
      '<div class="backdrop backdrop--90" data-key="perm-unico"><div class="modal modal--plain modal--tall pfu">' +
      p.metaHead(v) + '<div class="pf-scroll">' + p.sections(v, true) + '</div>' + p.sectionsFoot(v) + '</div></div>'
    );
  }

  /* ================================================================ */
  /** Contenido de página (variantes pagina / asistentePagina) o '' */
  function renderPage(s) {
    if (!s.wiz || s.mview !== 'form') return '';
    const v = F().vm(s);
    if (s.formVariant === 'asistentePagina') return renderAsistentePagina(v);
    if (s.formVariant === 'pagina') return renderPagina(v);
    return '';
  }

  /** Capas superpuestas (variantes asistente / drawer / modalUnico) o '' */
  function renderOverlay(s) {
    if (!s.wiz || s.tab !== 'Matrícula' || s.matItem !== 'perm') return '';
    const v = F().vm(s);
    if (s.formVariant === 'asistente') return renderAsistenteModal(v);
    if (s.formVariant === 'drawer') return renderDrawer(v);
    if (s.formVariant === 'modalUnico') return renderModalUnico(v);
    return '';
  }

  App.permisoForm = Object.assign(App.permisoForm || {}, { renderPage, renderOverlay });
})();
