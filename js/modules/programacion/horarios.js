/**
 * Programación › Horarios: distribución semanal (turnos × días) de la promoción elegida.
 * En Angular: HorariosComponent.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const store = () => App.ctx.store;
  const P = () => App.data.programacion;

  function render(s) {
    const D = P();
    const hp = s.promos.find((p) => p.id === Number(s.horPromo)) || s.promos[0];
    const hs = hp ? D.sectionsFor(hp) : [];
    const cursos = hp ? D.CURSOS[hp.producto] || [] : [];
    const info = hp ? hp.sede + ' · ' + hs.length + ' secciones · ' + ((D.PRODUCTOS.find((x) => x.code === hp.producto) || {}).name || '') : '';

    const rows = D.TURNOS.map(([turno, hours], ti) =>
      '<div class="hor-row"><div class="hor-turno"><span class="hor-turno__name">' + esc(turno) + '</span><span class="hor-turno__hours">' + esc(hours) + '</span></div>' +
      D.DAYS.map((d, di) =>
        '<div class="hor-cell" data-label="' + esc(d) + '">' +
        hs.map((sec, si) => ({ sec: sec, si: si }))
          .filter(({ sec, si }) => sec.turnoIdx === ti && (di === 5 ? si % 2 === 1 && ti === 0 : di % 2 === Math.floor(si / 3) % 2))
          .map(({ sec, si }) => {
            const c = D.CHIP[si % D.CHIP.length];
            return '<div class="hor-item" style="background:' + c[0] + '"><span class="hor-item__sec" style="color:' + c[1] + '">' + esc(sec.short) + ' · ' + esc(sec.aula) + '</span>' +
              '<span class="hor-item__course">' + esc(cursos.length ? cursos[(di + si) % cursos.length] : '') + '</span></div>';
          }).join('') +
        '</div>'
      ).join('') + '</div>'
    ).join('');

    return (
      App.ui.crumbs(['Inicio', 'Programación'], 'Horarios', { textSep: 'plain' }) +
      App.ui.pageHead('Horarios', 'Distribución semanal de clases por sección y turno.') +
      '<div class="filters filters--end filters--gap16">' +
      App.programacion.filterField('Promoción', 'filters__w260', { id: 'hor-promo', value: hp ? String(hp.id) : '', options: App.programacion.promoOpts(s), onChange: 'hors.promo' }) +
      '<span class="filters__info">' + esc(info) + '</span></div>' +
      '<div class="module-card module-card--hidden prog-card">' +
      '<div class="hor-head"><div class="hor-head__cell">TURNO</div>' + D.DAYS.map((d) => '<div class="hor-head__cell">' + esc(d) + '</div>').join('') + '</div>' +
      rows + '</div>'
    );
  }

  App.actions.register({ 'hors.promo': (ctx) => store().set({ horPromo: Number(ctx.value) }) });

  App.horarios = { render };
})();
