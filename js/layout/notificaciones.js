/**
 * Campana del navbar y su panel de notificaciones. Lo usan Gestión Académica y Configuración general.
 * En Angular: <app-notificaciones> + NotificacionesService.
 *
 * Estado: notifOpen · notifFiltro: 'todas' | 'noLeidas' | 'solicitudes' · notifLeidas: ids leídos · notifTodo: panel a toda la altura.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const store = () => App.ctx.store;
  /**
   * Bandeja visible: dentro de una institución, sus avisos y los generales del sistema;
   * en Configuración general, el consolidado de las instituciones al alcance del usuario.
   */
  const LISTA = () => {
    const todas = App.data.notificaciones;
    if (App.configSidebar) {
      const p = App.access && App.access.perfil && App.access.perfil();
      const a = p && p.alcance;
      return !a || a === '*' ? todas : todas.filter((n) => !n.inst || a[n.inst]);
    }
    const inst = App.ctx && App.ctx.store && App.ctx.store.get().theme;
    return todas.filter((n) => !n.inst || !inst || n.inst === inst);
  };

  const FILTROS = [['todas', 'Todas'], ['noLeidas', 'No leídas'], ['solicitudes', 'Solicitudes']];
  const VACIO = { todas: 'No tienes notificaciones.', noLeidas: 'Estás al día: no tienes notificaciones sin leer.', solicitudes: 'No hay solicitudes pendientes.' };

  /** Parte del estado inicial de cada aplicación. notifResueltas: solicitudes ya aprobadas. */
  const inicial = () => ({ notifOpen: false, notifFiltro: 'todas', notifTodo: false, notifResueltas: [], notifLeidas: App.data.notificaciones.filter((n) => n.leida).map((n) => n.id) });

  const leida = (s, n) => s.notifLeidas.includes(n.id);
  const pendiente = (s, n) => !!n.solicitud && !(s.notifResueltas || []).includes(n.id);
  const PASA = {
    todas: () => true,
    noLeidas: (s, n) => !leida(s, n),
    solicitudes: (s, n) => !!n.solicitud,
  };

  /** Avatar circular con iniciales (personas) o caja cuadrada con ícono (sistema); el punto marca lo no leído. */
  function marca(n, nueva) {
    const tono = n.tono === 'marca' ? 'marca' : 'neutro';
    return (
      '<span class="' + App.cx('notif__av', 'notif__av--' + n.clase, 'notif__av--' + tono) + '" aria-hidden="true">' +
      (n.clase === 'persona' ? esc(n.iniciales) : App.icon(n.icono, 16, { sw: 1.7 })) +
      (nueva ? '<span class="notif__dot"></span>' : '') +
      '</span>'
    );
  }

  function item(s, n) {
    const nueva = !leida(s, n);
    const texto = (n.actor ? '<strong>' + esc(n.actor) + '</strong> ' : '') + esc(n.texto);
    const plano = (n.actor ? n.actor + ' ' : '') + n.texto;
    let acciones = '';
    if (n.solicitud) {
      acciones = pendiente(s, n)
        ? '<div class="notif__acts">' +
          '<button type="button" class="notif__btn notif__btn--pri" data-click="notif.aprobar:' + n.id + '">Aprobar</button>' +
          '<button type="button" class="notif__btn" data-click="notif.ir:' + n.id + '">Revisar</button></div>'
        : '<span class="notif__done">' + App.icon('check', 14, { sw: 2 }) + 'Aprobada</span>';
    }
    return (
      '<li class="' + App.cx('notif__item', nueva && 'is-unread') + '" data-key="n-' + n.id + '">' +
      marca(n, nueva) +
      '<div class="notif__body">' +
      '<button type="button" class="notif__text" data-click="notif.ir:' + n.id + '" aria-label="' + esc(plano) + (nueva ? ' (sin leer)' : '') + '">' + texto + '</button>' +
      '<span class="notif__meta">' + esc(n.ambito) + ' · ' + esc(n.time) + '</span>' +
      acciones +
      '</div>' +
      '</li>'
    );
  }

  function panel(s, n) {
    const lista = LISTA().filter((x) => PASA[s.notifFiltro](s, x));
    return (
      '<div class="' + App.cx('notif', s.notifTodo && 'is-full') + '" role="dialog" aria-label="Notificaciones" data-key="notif">' +
      '<div class="notif__head"><span class="notif__title">Notificaciones</span>' +
      '<button type="button" class="notif__mark" data-click="notif.leerTodas"' + (n ? '' : ' disabled') + '>Marcar todas como leídas</button></div>' +
      '<div class="notif__tabs" role="tablist" aria-label="Filtrar notificaciones">' + FILTROS.map(([id, label]) =>
        '<button type="button" role="tab" class="' + App.cx('notif__tab', s.notifFiltro === id && 'is-on') + '" aria-selected="' + (s.notifFiltro === id) + '" data-click="notif.filtro:' + id + '">' + label +
        (id === 'todas' && n ? '<span class="notif__count" aria-label="' + n + ' sin leer">' + n + '</span>' : '') + '</button>').join('') + '</div>' +
      (lista.length ? '<ul class="notif__list">' + lista.map((x) => item(s, x)).join('') + '</ul>' : '<p class="notif__empty">' + VACIO[s.notifFiltro] + '</p>') +
      '<div class="notif__foot"><button type="button" class="notif__all" data-click="notif.todas">Ver todas las notificaciones →</button></div>' +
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
    'notif.aprobar': (ctx) => {
      const id = Number(ctx.arg);
      store().set((st) => ({ notifResueltas: Array.from(new Set((st.notifResueltas || []).concat(id))) }));
      marcar([id]);
      App.feedback.show('success', 'Solicitud aprobada');
    },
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
