/**
 * Búsqueda de alumno (plantilla maestra de la Card superior), compartida por
 * Interface › Actualización de Interface y Matrícula › Pre-Matrícula / Alumnos Nuevos y Cambio de Horario.
 *
 *   App.studentSearch.render({ pfx, title, q, open, focus, err, list, selected, placeholder, disabled })
 *     → título con ícono + combobox (autocompletado, botón X) + botón primario «Buscar».
 *   App.studentSearch.state({ nf, emptyText })
 *     → estado vacío inicial o «sin resultados» (en lugar de la ficha y la card de trabajo).
 *   App.studentSearch.info(title, [[etiqueta, valor, { html }]], cls)
 *     → franja de solo lectura (fondo gris) con los datos del alumno, bajo una línea divisoria.
 *   App.studentSearch.register(pfx, { cur, upd, alumnos, load, reset })
 *     → registra las acciones <pfx>.q / .open / .close / .key / .clear / .pick / .buscar.
 *
 * El estado vive en cada módulo: { q, open, focus, err, nf } + lo propio del módulo.
 * En Angular: <app-student-search> (+ StudentService.buscar).
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const norm = (t) => App.format.norm(t || '');

  /** Todas las palabras buscadas están en la etiqueta o en el dato adicional del alumno (a.detalle, p. ej. su DNI). */
  const coincide = (a, t) => t.split(/\s+/).every((w) => norm(a.label + ' ' + (a.detalle || '')).includes(w));

  /** Sugerencias según el texto escrito. */
  const sugeridos = (q, list) => {
    const t = norm(q);
    return list.filter((a) => !t || coincide(a, t));
  };

  /** Etiqueta exacta, código o una sola coincidencia por nombre. */
  function resolver(q, list) {
    const t = norm(q).trim();
    if (!t) return null;
    return list.find((a) => norm(a.label) === t) || list.find((a) => a.codigo === t.split(' ')[0]) ||
      (function () { const m = list.filter((a) => coincide(a, t)); return m.length === 1 ? m[0] : null; })();
  }

  function render(o) {
    const p = o.pfx;
    const opts = sugeridos(o.q, o.list).map((a, i) =>
      '<li role="option" id="' + p + '-opt-' + i + '" aria-selected="' + (a.codigo === o.selected) + '" class="' +
      App.cx('ps__opt', a.codigo === o.selected && 'is-sel', i === o.focus && 'is-focus') + '" data-mousedown="' + p + '.pick" data-cod="' + a.codigo + '">' + esc(a.label) + (a.detalle ? '<span class="stu-search__det">' + esc(a.detalle) + '</span>' : '') + '</li>'
    ).join('');
    return (
      '<div class="stu-search">' +
      App.ui.cardHead('search', o.title || 'Búsqueda de alumno', { plain: true, id: p + '-search-t' }) +
      '<div class="stu-search__row">' +
      '<div class="combo combo--clearable" data-key="' + p + '-combo">' +
      '<div class="search"><span class="search__icon">' + App.icon('search', 16, { stroke: 'var(--zg-muted)' }) + '</span>' +
      '<input id="' + p + '-q" class="' + App.cx('search__input search__input--44 combo__input', o.err && 'is-error') + '" role="combobox" autocomplete="off"' +
      ' aria-labelledby="' + p + '-search-t" aria-autocomplete="list" aria-controls="' + p + '-list" aria-expanded="' + !!o.open + '"' +
      (o.open && o.focus >= 0 ? ' aria-activedescendant="' + p + '-opt-' + o.focus + '"' : '') +
      (o.err ? ' aria-invalid="true" aria-describedby="' + p + '-err"' : '') +
      ' value="' + esc(o.q) + '" placeholder="' + esc(o.placeholder || 'Código o apellidos y nombres del alumno') + '"' +
      ' data-input="' + p + '.q" data-focus="' + p + '.open" data-blur="' + p + '.close" data-keydown="' + p + '.key"' + (o.disabled ? ' disabled' : '') + '>' +
      (o.q && !o.disabled ? '<button type="button" class="combo__clear" aria-label="Limpiar búsqueda" data-click="' + p + '.clear">' + App.icon('close', 16) + '</button>' : '') +
      '</div>' +
      (o.open
        ? '<div class="combo__panel"><ul class="ps__list" id="' + p + '-list" role="listbox" aria-label="Alumnos">' +
          (opts || '<li class="ps__empty">Sin coincidencias</li>') + '</ul></div>'
        : '') +
      '</div>' +
      '<button type="button" class="btn btn--primary btn--large" data-click="' + p + '.buscar"' + (o.disabled ? ' disabled' : '') + '>' + App.icon('search', 16) + 'Buscar</button>' +
      '</div>' +
      (o.err ? '<span id="' + p + '-err" class="field-error stu-search__err" role="alert">' + esc(o.err) + '</span>' : '') +
      '</div>'
    );
  }

  function state(o) {
    const nf = !!o.nf;
    return (
      '<div class="state-msg" role="status">' +
      '<span class="' + App.cx('state-msg__icon', nf && 'state-msg__icon--nf') + '" aria-hidden="true">' + App.icon(nf ? 'search' : 'user', 24) + '</span>' +
      (nf
        ? '<p class="state-msg__title">No se encontraron alumnos con los datos ingresados.</p>' +
          '<p class="state-msg__text">Intenta con otro código o nombre.</p>'
        : '<p class="state-msg__text">' + esc(o.emptyText) + '</p>') +
      '</div>'
    );
  }

  function info(title, items, cls) {
    return (
      '<div class="stu-info">' +
      (title ? App.ui.cardHead('info', title, { plain: true, sm: true, tag: 'h3' }) : '') +
      '<dl class="' + App.cx('info-strip', cls) + '">' +
      items.map(([k, v, o]) => '<div class="info-strip__item"><dt>' + esc(k) + '</dt><dd>' + (o && o.html ? v : esc(v)) + '</dd></div>').join('') +
      '</dl></div>'
    );
  }

  /**
   * Acciones del buscador. h = {
   *   cur(): estado actual · upd(patch): mezcla en el estado · alumnos(): lista
   *   load(a): carga el alumno elegido · reset(): patch del estado vacío (sin alumno)
   * }
   */
  function register(p, h) {
    const vaciar = () => Object.assign({ nf: '', err: '' }, h.reset());
    App.actions.register({
      // Al vaciar el input se vuelve al estado vacío inicial.
      [p + '.q']: (ctx) => h.upd(Object.assign({ q: ctx.value, open: true, focus: -1, err: '' }, (ctx.value || '').trim() ? {} : vaciar())),
      [p + '.open']: () => h.upd({ open: true }),
      [p + '.close']: () => h.upd({ open: false, focus: -1 }),
      [p + '.pick']: (ctx) => {
        ctx.ev.preventDefault(); // conserva el foco en el input
        const a = h.alumnos().find((x) => x.codigo === ctx.data.cod);
        if (a) h.load(a);
      },
      [p + '.clear']: () => {
        h.upd(Object.assign({ q: '', open: true, focus: -1 }, vaciar()));
        requestAnimationFrame(() => { const el = document.getElementById(p + '-q'); if (el) el.focus(); });
      },
      [p + '.key']: (ctx) => {
        const st = h.cur();
        const list = sugeridos(st.q, h.alumnos());
        const k = ctx.ev.key;
        if (k === 'ArrowDown' || k === 'ArrowUp') {
          ctx.ev.preventDefault();
          if (!list.length) return;
          const d = k === 'ArrowDown' ? 1 : -1;
          h.upd({ open: true, focus: st.open ? (st.focus + d + list.length) % list.length : 0 });
        } else if (k === 'Enter') {
          ctx.ev.preventDefault();
          if (st.open && st.focus >= 0 && list[st.focus]) h.load(list[st.focus]);
          else App.actions.run(p + '.buscar');
        } else if (k === 'Escape' && st.open) {
          ctx.ev.preventDefault();
          h.upd({ open: false, focus: -1 });
        }
      },
      [p + '.buscar']: () => {
        const st = h.cur();
        if (!(st.q || '').trim()) return h.upd(Object.assign(vaciar(), { err: 'Ingresa el código o el nombre del alumno.', open: false }));
        const a = resolver(st.q, h.alumnos());
        if (a) return h.load(a);
        // Varias coincidencias: elegir de la lista; ninguna: estado «sin resultados».
        if (sugeridos(st.q, h.alumnos()).length > 1) return h.upd({ open: true, focus: 0, err: 'Hay varios alumnos con ese nombre: selecciona uno de la lista.' });
        h.upd(Object.assign(vaciar(), { nf: st.q, open: false }));
      },
    });
  }

  App.studentSearch = { render, state, info, register, sugeridos };
})();
