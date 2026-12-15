/**
 * Mensajes de confirmación:
 *  - éxito  -> toast flotante arriba a la derecha (4.5 s + 300 ms de salida)
 *  - error / warning / info -> banner fijo al inicio del contenido (7 s)
 *
 *   App.feedback.show('success', 'Permiso registrado', 'El permiso … se registró correctamente.')
 *
 * Estado: store.alert = { type, title, desc }, store.alertOut (animación de salida).
 * En Angular: un NotificationService + componentes <app-toast> y <app-banner>.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;

  let tA = null;
  let tB = null;
  const store = () => App.ctx.store;

  function show(type, title, desc) {
    clearTimeout(tA);
    clearTimeout(tB);
    store().set({ alert: { type: type, title: title, desc: desc }, alertOut: false });
    if (type === 'success') {
      tA = setTimeout(() => {
        store().set({ alertOut: true });
        tB = setTimeout(() => store().set({ alert: null, alertOut: false }), 300);
      }, 4500);
    } else {
      tA = setTimeout(() => store().set({ alert: null }), 7000);
    }
  }

  function close() {
    clearTimeout(tA);
    clearTimeout(tB);
    store().set({ alertOut: true });
    tB = setTimeout(() => store().set({ alert: null, alertOut: false }), 300);
  }

  /** Toast de éxito (se ubica fuera del <main>). */
  function renderToast(s) {
    const a = s.alert;
    if (!a || a.type !== 'success') return '';
    return (
      '<div class="' + App.cx('toast', s.alertOut && 'is-out') + '" role="status" aria-live="polite" data-key="toast">' +
      '<span class="toast__icon" aria-hidden="true">' + App.icon('check', 18) + '</span>' +
      '<div class="toast__body"><span class="toast__title">' + esc(a.title) + '</span>' + (a.desc ? '<span class="toast__desc">' + esc(a.desc) + '</span>' : '') + '</div>' +
      '<button type="button" class="toast__close" aria-label="Cerrar notificación" data-click="feedback.close">' + App.icon('close', 16) + '</button>' +
      '</div>'
    );
  }

  const BANNER_ICON = {
    error: App.icon('cross-circle', 20),
    warning: App.icon('warn', 20, { sw: 2 }), /* sin equivalente en Figma */
    info: App.icon('info', 20),
  };

  /** Banner (error / advertencia / información) al inicio del contenido. */
  function renderBanner(s) {
    const a = s.alert;
    if (!a || a.type === 'success') return '';
    return (
      '<div class="banner banner--' + a.type + '" role="' + (a.type === 'info' ? 'status' : 'alert') + '" aria-live="polite" data-key="banner">' +
      '<span class="banner__icon">' + (BANNER_ICON[a.type] || BANNER_ICON.info) + '</span>' +
      '<div class="banner__body"><span class="banner__title">' + esc(a.title) + '</span><span class="banner__desc">' + esc(a.desc) + '</span></div>' +
      '<button type="button" class="banner__close" aria-label="Cerrar mensaje" data-click="feedback.close">' + App.icon('close', 14, { sw: 2.2 }) + '</button>' +
      '</div>'
    );
  }

  App.actions.register({ 'feedback.close': close });

  App.feedback = { show, close, renderToast, renderBanner };
})();
