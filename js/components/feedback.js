/**
 * Notificaciones del Design System. Tres variantes:
 *
 *  - Toast: respuesta breve a una acción. Dura 7 s en todos los casos o hasta cerrarlo.
 *      App.feedback.show('success', 'Permiso registrado')
 *      App.feedback.show('neutral', 'Documento archivado', { icon: 'file-check', action: { label: 'Deshacer', on: 'doc.undo:3' } })
 *    Tipos: neutral | info | success | error (el Design System no define toast de advertencia).
 *    Mensajes cortos y concisos: una sola frase, sin punto final.
 *
 *  - In-line: estado de la vista actual; devuelve HTML para incluir en la plantilla.
 *      App.feedback.inline({ type: 'info', title: 'Datos precargados', text: '…', link: { label, href } })
 *    Tipos: neutral | info | warning | error. El neutro no lleva ícono salvo que se indique `icon`.
 *
 *  - Alert banner: aviso fijo al inicio de la pantalla hasta que el usuario lo cierre.
 *      App.feedback.showBanner('Mensaje.', { label: 'Link', href: '…' })
 *
 * Estado: store.toast = { type, text, icon, action }, store.toastOut (salida), store.banner = { text, link }.
 * En Angular: un NotificationService + <app-toast>, <app-inline-notification> y <app-alert-banner>.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;

  const DURACION = 7000;
  const SALIDA = 300;
  const TOAST_ICON = { neutral: 'interrogation', info: 'info', success: 'okCircle', error: 'errCircle' };
  const INLINE_ICON = { info: 'info', warning: 'errCircle', error: 'errCircle' };

  let timer = null;
  const store = () => App.ctx.store;

  /* ---------------------------- Toast ------------------------------ */
  function show(type, text, o) {
    clearTimeout(timer);
    store().set({ toast: Object.assign({ type: TOAST_ICON[type] ? type : 'neutral', text: text }, o), toastOut: false });
    timer = setTimeout(close, DURACION);
  }

  function close() {
    clearTimeout(timer);
    store().set({ toastOut: true });
    timer = setTimeout(() => store().set({ toast: null, toastOut: false }), SALIDA);
  }

  function renderToast(s) {
    const t = s.toast;
    if (!t) return '';
    return (
      '<div class="' + App.cx('toast toast--' + t.type, s.toastOut && 'is-out') + '" role="' + (t.type === 'error' ? 'alert' : 'status') + '" data-key="toast">' +
      '<span class="toast__icon">' + App.icon(t.icon || TOAST_ICON[t.type], 20) + '</span>' +
      '<span class="toast__text">' + esc(t.text) + '</span>' +
      (t.action ? '<button type="button" class="toast__action" data-click="feedback.action">' + esc(t.action.label) + '</button>' : '') +
      '<span class="toast__sep"></span>' +
      '<button type="button" class="toast__close" aria-label="Cerrar notificación" data-click="feedback.close">' + App.icon('close', 20) + '</button>' +
      '</div>'
    );
  }

  const linkHtml = (l, cls) => (l ? ' <a class="' + cls + '" href="' + esc(l.href) + '">' + esc(l.label) + '</a>' : '');

  /* --------------------------- In-line ------------------------------ */
  function inline(o) {
    const icon = o.icon || INLINE_ICON[o.type];
    return (
      '<div class="' + App.cx('inline-notif inline-notif--' + o.type, o.cls) + '"' + (o.type === 'error' ? ' role="alert"' : '') + '>' +
      (icon ? '<span class="inline-notif__icon">' + App.icon(icon, 16) + '</span>' : '') +
      '<div class="inline-notif__body"><span class="inline-notif__title">' + esc(o.title) + '</span>' +
      '<span class="inline-notif__text">' + esc(o.text) + linkHtml(o.link, 'inline-notif__link') + '</span></div></div>'
    );
  }

  /* ------------------------- Alert banner --------------------------- */
  const showBanner = (text, link) => store().set({ banner: { text: text, link: link } });

  function renderBanner(s) {
    const b = s.banner;
    if (!b) return '';
    return (
      '<div class="alert-banner" role="status" data-key="alert-banner">' +
      '<span class="alert-banner__text">' + esc(b.text) + linkHtml(b.link, 'alert-banner__link') + '</span>' +
      '<button type="button" class="alert-banner__close" aria-label="Cerrar aviso" data-click="feedback.closeBanner">' + App.icon('close', 20) + '</button>' +
      '</div>'
    );
  }

  App.actions.register({
    'feedback.close': close,
    'feedback.action': () => {
      const t = store().get().toast;
      if (!t || !t.action) return;
      close();
      App.actions.run(t.action.on);
    },
    'feedback.closeBanner': () => store().set({ banner: null }),
  });

  App.feedback = { show, close, renderToast, inline, showBanner, renderBanner };
})();
