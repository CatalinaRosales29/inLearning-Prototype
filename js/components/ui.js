/**
 * Piezas de UI pequeñas y reutilizables (equivalen a componentes presentacionales de Angular):
 *   App.ui.crumbs(['Inicio', 'Matrícula'], 'Registro de permisos')  -> <app-breadcrumb>
 *   App.ui.pageHead('Título', 'Descripción', accionHtml)             -> <app-page-header>
 *   App.ui.pageBar('Título', 'Badge', [['Usuario', '…']])           -> encabezado con badge y metadatos
 *   App.ui.cardHead('filter', 'Filtros de búsqueda')                  -> título de tarjeta con ícono
 *   App.ui.ck(on)                                                    -> casilla de verificación
 *   App.ui.ckBtn(on, { label, click, attrs, disabled })              -> casilla accionable (tablas)
 *   App.ui.radio(on)                                                 -> botón de opción
 *   App.ui.placeholder(...)                                          -> módulo fuera del prototipo
 *   App.ui.saveBar({ text, hint, discard, save })                    -> barra fija de cambios pendientes
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;


  function sep() {
    return App.icon('chevRight', 12, { sw: 2.2, stroke: 'var(--color-gray-500)' });
  }

  /** items: textos (string) o { label, click } para migas con enlace. */
  function crumbs(items, current, opts) {
    const o = opts || {};
    const separator = o.textSep === 'plain' ? '<span>›</span>' : o.textSep ? '<span class="crumbs__sep-txt--light">›</span>' : sep();
    return (
      '<div class="crumbs">' +
      items.map((it) =>
        (typeof it === 'string'
          ? '<span>' + esc(it) + '</span>'
          : '<button type="button" class="crumbs__link" data-click="' + it.click + '">' + esc(it.label) + '</button>') + separator
      ).join('') +
      '<span class="crumbs__current">' + esc(current) + '</span></div>'
    );
  }

  function pageHead(title, desc, action) {
    const text = '<h1 class="page-title">' + esc(title) + '</h1>' + (desc ? '<p class="page-desc">' + esc(desc) + '</p>' : '');
    if (!action) return '<div class="page-head">' + text + '</div>';
    return '<div class="page-head page-head--row"><div class="page-head__text">' + text + '</div>' + action + '</div>';
  }

  function ck(on, cls) {
    return '<span class="' + App.cx('ck', on && 'is-on', cls) + '" aria-hidden="true">' + (on ? App.icon('check', 11, { stroke: 'var(--color-white)', sw: 3.4 }) : '') + '</span>';
  }

  function radio(on, cls) {
    return '<span class="' + App.cx('radio', on && 'is-on', cls) + '"><span class="radio__dot"></span></span>';
  }

  /** Pantalla de módulo/opción que no forma parte del prototipo (tal como en el diseño). */
  function placeholder(crumbsHtml, title, text, btnLabel, btnAction) {
    return (
      crumbsHtml +
      '<h1 class="page-title page-title--spaced">' + esc(title) + '</h1>' +
      '<div class="placeholder"><span>' + esc(text) + '</span>' +
      '<button type="button" class="btn btn--primary" data-click="' + btnAction + '">' + esc(btnLabel) + '</button></div>'
    );
  }

  /**
   * Encabezado con badge y metadatos a la derecha.
   *   App.ui.pageBar('Título', 'Masivo', [['Usuario', 'Coord. Académico'], ['Estado de ciclo', '2026-II']])
   */
  function pageBar(title, badge, meta) {
    return (
      '<div class="page-bar">' +
      '<div class="page-bar__title"><h1 class="page-title">' + esc(title) + '</h1>' + (badge ? '<span class="page-badge">' + esc(badge) + '</span>' : '') + '</div>' +
      (meta && meta.length
        ? '<div class="page-meta">' +
          meta.map(([k, v]) => '<span>' + esc(k) + ': <strong>' + esc(v) + '</strong></span>').join('<span class="page-meta__sep" aria-hidden="true"></span>') +
          '</div>'
        : '') +
      '</div>'
    );
  }

  /** Título de tarjeta con ícono. o: { id, tag ('h2'), sm (subtítulo), plain (sin borde ni padding) } */
  function cardHead(icon, title, o) {
    o = o || {};
    const tag = o.tag || 'h2';
    return (
      '<div class="' + App.cx('card-head', o.plain && 'card-head--plain') + '"><span class="card-head__icon">' + App.icon(icon, o.sm ? 16 : 18) + '</span>' +
      '<' + tag + (o.id ? ' id="' + o.id + '"' : '') + ' class="' + App.cx('card-head__title', o.sm && 'card-head__title--sm') + '">' + esc(title) + '</' + tag + '></div>'
    );
  }

  /** Checkbox accionable (tablas). o: { label, click, attrs, disabled } */
  function ckBtn(on, o) {
    o = o || {};
    return (
      '<button type="button" class="ck-btn" role="checkbox" aria-checked="' + !!on + '" aria-label="' + esc(o.label || '') + '"' +
      (o.click && !o.disabled ? ' data-click="' + o.click + '"' : '') + (o.attrs || '') + (o.disabled ? ' disabled' : '') + '>' + ck(on) + '</button>'
    );
  }

  /** Barra fija de cambios pendientes. text: HTML · discard, save: [etiqueta, acción] */
  function saveBar(o) {
    return (
      '<div class="save-bar" role="region" aria-label="Cambios pendientes" data-key="save-bar">' +
      '<div class="save-bar__text"><span aria-live="polite">' + o.text + '</span>' + (o.hint ? '<span class="save-bar__hint">' + esc(o.hint) + '</span>' : '') + '</div>' +
      '<div class="save-bar__actions"><button type="button" class="btn btn--secondary" data-click="' + o.discard[1] + '">' + esc(o.discard[0]) + '</button>' +
      '<button type="button" class="btn btn--primary" data-click="' + o.save[1] + '">' + esc(o.save[0]) + '</button></div></div>'
    );
  }

  App.ui = { crumbs, pageHead, pageBar, cardHead, ck, ckBtn, radio, placeholder, saveBar };
})();
