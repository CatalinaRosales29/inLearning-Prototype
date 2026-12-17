/**
 * Campana del navbar y su panel de notificaciones. Lo usan Gestión Académica y Configuración general.
 * En Angular: <app-notificaciones> + NotificacionesService.
 *
 * Estado: notifOpen · notifFiltro: 'todas' | 'noLeidas' | 'urgentes' · notifLeidas: ids leídos · notifTodo: panel a toda la altura.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const store = () => App.ctx.store;
  const LISTA = () => App.data.notificaciones;

  /** Ícono por prioridad; el color sale de .notif__icon--<tipo>. */
  const ICONO = { critica: 'errCircle', vence: 'clock', permiso: 'perm', ok: 'okCircle' };
  const FILTROS = [['todas', 'Todas'], ['noLeidas', 'No leídas'], ['urgentes', 'Urgentes']];
  const VACIO = { todas: 'No tienes notificaciones.', noLeidas: 'Estás al día: no tienes notificaciones sin leer.', urgentes: 'No hay notificaciones urgentes.' };

  /** Parte del estado inicial de cada aplicación. */
  const inicial = () => ({ notifOpen: false, notifFiltro: 'todas', notifTodo: false, notifLeidas: LISTA().filter((n) => n.leida).map((n) => n.id) });

  const leida = (s, n) => s.notifLeidas.includes(n.id);
  /** Urgente: alerta crítica o vencimiento próximo. */
  const PASA = {
    todas: () => true,
    noLeidas: (s, n) => !leida(s, n),
    urgentes: (s, n) => n.tipo === 'critica' || n.tipo === 'vence',
  };

  function item(s, n) {
    const nueva = !leida(s, n);
    const bajar = n.ir === 'descargar';
    return (
      '<li class="' + App.cx('notif__item', nueva && 'is-unread') + '" data-key="n-' + n.id + '">' +
      '<span class="notif__icon notif__icon--' + n.tipo + '">' + App.icon(ICONO[n.tipo], 18) + '</span>' +
      '<div class="notif__body">' +
      '<button type="button" class="notif__name" data-click="notif.leer:' + n.id + '"' + (nueva ? ' aria-label="' + esc(n.titulo) + ' (sin leer)"' : '') + '>' + esc(n.titulo) + '</button>' +
      '<span class="notif__desc">' + esc(n.desc) + '</span>' +
      '<span class="notif__meta"><span class="notif__mod">' + esc(n.modulo) + '</span>' + esc(n.time) + '</span>' +
      '<button type="button" class="notif__link" data-click="notif.ir:' + n.id + '">' + (bajar ? App.icon('download', 14) : '') + esc(n.enlace) + (bajar ? '' : App.icon('arrowRight', 14)) + '</button>' +
      '</div>' +
      (nueva ? '<span class="notif__dot" aria-hidden="true"></span>' : '') +
      '</li>'
    );
  }

  function panel(s, n) {
    const lista = LISTA().filter((x) => PASA[s.notifFiltro](s, x));
    return (
      '<div class="' + App.cx('notif', s.notifTodo && 'is-full') + '" role="dialog" aria-label="Notificaciones" data-key="notif">' +
      '<div class="notif__head"><span class="notif__title">Notificaciones</span>' +
      (n ? '<span class="notif__count" aria-label="' + n + ' sin leer">' + n + '</span>' : '') +
      '<button type="button" class="notif__link notif__mark" data-click="notif.leerTodas"' + (n ? '' : ' disabled') + '>Marcar leídas</button></div>' +
      '<div class="notif__tabs" role="group" aria-label="Filtrar notificaciones">' + FILTROS.map(([id, label]) =>
        '<button type="button" class="' + App.cx('notif__tab', s.notifFiltro === id && 'is-on') + '" aria-pressed="' + (s.notifFiltro === id) + '" data-click="notif.filtro:' + id + '">' + label + '</button>').join('') + '</div>' +
      (lista.length ? '<ul class="notif__list">' + lista.map((x) => item(s, x)).join('') + '</ul>' : '<p class="notif__empty">' + VACIO[s.notifFiltro] + '</p>') +
      '<div class="notif__foot"><button type="button" class="notif__link" data-click="notif.todas">Ver todas las notificaciones' + App.icon('arrowRight', 14) + '</button></div>' +
      '</div>'
    );
  }

  /** Campana con su contador y, si está abierto, el panel anclado debajo. */
  function render(s) {
    const n = LISTA().filter((x) => !leida(s, x)).length;
    return (
      '<div class="nb__notif" data-key="nb-notif" data-keydown="notif.tecla">' +
      '<button type="button" id="nb-bell" class="nb__icon-btn" title="Notificaciones" aria-label="Notificaciones' + (n ? ', ' + n + ' sin leer' : '') + '" aria-haspopup="dialog" aria-expanded="' + !!s.notifOpen + '" data-click="notif.alternar">' + App.icon('bell', 19, { sw: 1.7 }) +
      (n ? '<span class="nb__badge">' + n + '</span>' : '') + '</button>' +
      (s.notifOpen ? panel(s, n) : '') +
      '</div>'
    );
  }

  const marcar = (ids) => store().set((s) => ({ notifLeidas: Array.from(new Set(s.notifLeidas.concat(ids))) }));

  /** Ocupación por promoción en CSV (UTF-8 con BOM, para que Excel respete las tildes). */
  function reporteOcupacion() {
    const filas = [['Promoción', 'Sede', 'Estado', 'Matriculados', 'Vacantes', 'Ocupación (%)']].concat(
      store().get().promos.map((p) => [App.data.programacion.codeOf(p), p.sede, p.estado, p.mat, p.cap, Math.round((p.mat / p.cap) * 100)]));
    const csv = filas.map((f) => f.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ocupacion-por-promocion.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /** Abre la vista de la notificación: dentro de la misma aplicación o en la otra página. */
  function abrir(n) {
    const enConfig = !!App.configSidebar;
    const esConfig = ['usuarios', 'roles', 'auditoria'].includes(n.ir);
    if (n.ir === 'descargar') {
      if (enConfig) App.auditoriaExport.csv(App.data.auditoria.REGISTROS);
      else reporteOcupacion();
      return App.feedback.show('success', 'Reporte descargado');
    }
    if (esConfig && !enConfig) window.location.href = 'configuracion.html?vista=' + n.ir;
    else if (!esConfig && enConfig) window.location.href = 'gestion-academica.html?inst=' + n.inst + '&ir=' + n.ir;
    else {
      store().set({ notifOpen: false });
      App.actions.run((enConfig ? 'conf.item:' : 'nav.item:') + n.ir, { data: {} });
    }
  }

  App.actions.register({
    'notif.alternar': () => store().set((s) => ({ userOpen: false, notifOpen: !s.notifOpen, notifFiltro: 'todas', notifTodo: false })),
    'notif.filtro': (ctx) => store().set({ notifFiltro: ctx.arg }),
    'notif.leer': (ctx) => marcar([Number(ctx.arg)]),
    'notif.leerTodas': () => marcar(LISTA().map((n) => n.id)),
    // No hay una página propia: muestra la lista completa y el panel crece hasta ocupar el alto de la ventana.
    'notif.todas': () => store().set({ notifFiltro: 'todas', notifTodo: true }),
    'notif.ir': (ctx) => {
      const n = LISTA().find((x) => x.id === Number(ctx.arg));
      marcar([n.id]);
      abrir(n);
    },
    'notif.tecla': (ctx) => {
      if (ctx.ev.key !== 'Escape' || !store().get().notifOpen) return;
      store().set({ notifOpen: false });
      document.getElementById('nb-bell').focus();
    },
  });

  App.notificaciones = { render, inicial };
})();
