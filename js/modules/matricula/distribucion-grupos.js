/**
 * Matrícula › Distribución entre grupos: traslado de alumnos entre dos grupos de una promoción.
 *
 * Estado (store.dg):
 *   promo      id de la promoción elegida
 *   o, d       { grupo, q, sel } panel de origen y de destino (sel: { códigoAlumno: true })
 *   mov        { códigoAlumno: idGrupo } traslados pendientes de guardar
 *   guardados  { idPromoción: { idGrupo: [alumnos] } } distribución ya guardada
 *
 * Con traslados pendientes, la promoción y los grupos quedan fijos hasta guardar o descartar.
 * En Angular: DistribucionGruposComponent + <app-transfer-panel> (origen y destino).
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const store = () => App.ctx.store;
  const PROMOS = () => App.data.distribucion.PROMOCIONES;

  const panelVacio = (grupo) => ({ grupo: grupo || '', q: '', sel: {} });
  const inicial = () => ({ promo: '', o: panelVacio(), d: panelVacio(), mov: {}, guardados: {} });
  const cur = () => store().get().dg || inicial();
  const upd = (patch) => store().set({ dg: Object.assign({}, cur(), patch) });

  const alumnosTxt = (n) => n + (n === 1 ? ' alumno' : ' alumnos');

  /* --------------------------------------------------------------- */
  /* Valores derivados (getters del componente)                        */
  /* --------------------------------------------------------------- */
  function vm(dg) {
    const promo = PROMOS().find((p) => p.id === dg.promo) || null;
    const guardado = (g) => (dg.guardados[dg.promo] || {})[g.id] || g.alumnos;

    function panel(lado, otro) {
      const g = promo && promo.grupos.find((x) => x.id === dg[lado].grupo);
      if (!g) return { lado: lado, grupo: null, sel: [] };
      const par = promo.grupos.find((x) => x.id === dg[otro].grupo);
      // Los recién llegados van primero, para que el cambio quede a la vista.
      const nuevos = par ? guardado(par).filter((a) => dg.mov[a.codigo] === g.id) : [];
      const lista = nuevos.concat(guardado(g).filter((a) => !dg.mov[a.codigo]));
      const q = App.format.norm(dg[lado].q);
      const visibles = q ? lista.filter((a) => App.format.norm(a.codigo + ' ' + a.nombre).includes(q)) : lista;
      return {
        lado: lado, grupo: g, lista: lista, visibles: visibles, nuevos: nuevos.length,
        libres: g.cap - lista.length,
        sel: lista.filter((a) => dg[lado].sel[a.codigo]),
        todos: visibles.length > 0 && visibles.every((a) => dg[lado].sel[a.codigo]),
      };
    }

    return { promo: promo, o: panel('o', 'd'), d: panel('d', 'o'), pendientes: Object.keys(dg.mov).length };
  }

  /* --------------------------------------------------------------- */
  /* Contexto: promoción                                               */
  /* --------------------------------------------------------------- */
  function contexto(dg, v) {
    return (
      '<section class="module-card dg-ctx" aria-label="Promoción">' +
      '<div class="field dg-ctx__field"><label for="dg-promo">Promoción / Carrera</label>' +
      App.PSelect.render({
        id: 'dg-ps-promo', inputId: 'dg-promo', ariaLabel: 'Promoción / Carrera', value: dg.promo, options: App.PSelect.options('', PROMOS(), 'id', 'label'),
        height: 44, onChange: 'dg.promo', search: true, disabled: v.pendientes > 0, placeholder: 'Selecciona una promoción',
      }) + '</div>' +
      (v.promo
        ? '<div class="page-meta"><span>Sede: <strong>' + esc(v.promo.sede) + '</strong></span><span class="page-meta__sep" aria-hidden="true"></span>' +
          '<span>Periodo activo: <strong>' + esc(v.promo.periodo) + '</strong></span></div>'
        : '') +
      '</section>'
    );
  }

  /** Ilustración del estado vacío: dos listas y el traslado entre ellas. */
  function sinPromocion() {
    const hoja = '<span class="dg-ill__panel"><i></i><i></i><i></i><i></i></span>';
    return (
      '<section class="module-card dg-empty" role="status" data-key="dg-empty">' +
      '<div class="dg-ill" aria-hidden="true">' + hoja + '<span class="dg-ill__go">' + App.icon('chevRight', 16) + '</span>' + hoja + '</div>' +
      '<p class="state-msg__text">Selecciona una promoción arriba para cargar los grupos disponibles</p></section>'
    );
  }

  /* --------------------------------------------------------------- */
  /* Paneles                                                           */
  /* --------------------------------------------------------------- */
  const TXT = {
    o: { label: 'Grupo de origen', buscar: 'Buscar alumno por código o nombre...', vacio: 'Elige el grupo del que saldrán los alumnos.' },
    d: { label: 'Grupo de destino', buscar: 'Buscar en destino...', vacio: 'Elige el grupo que recibirá a los alumnos.' },
  };

  const chip = (tono, icon, texto) => '<span class="chip chip--soft chip--' + tono + '">' + (icon ? App.icon(icon, 12) : '') + esc(texto) + '</span>';

  function chips(p) {
    const ocup = p.lista.length + ' / ' + p.grupo.cap + ' alumnos';
    const tono = p.libres <= 0 ? 'ko' : p.libres <= 3 ? 'warning' : null;
    return (
      '<div class="dg-chips">' + chip('neutral', 'building', p.grupo.aula) +
      (p.lado === 'o'
        ? chip(tono || 'neutral', 'user', ocup + (p.libres <= 0 ? ' · Lleno' : ''))
        : chip('neutral', 'user', ocup) +
          chip(tono || 'ok', '', p.libres <= 0 ? 'Sin cupos' : p.libres === 1 ? '1 cupo disponible' : p.libres + ' cupos disponibles')) +
      '</div>'
    );
  }

  function fila(dg, p, a) {
    const on = !!dg[p.lado].sel[a.codigo];
    const nuevo = !!dg.mov[a.codigo];
    // La fila completa acciona la casilla (el clic del botón burbujea hasta ella).
    return (
      '<tr class="' + App.cx('tbl__row--line dg-row', on && 'is-on', nuevo && 'is-new') + '" data-key="' + p.lado + a.codigo + '" data-click="dg.row:' + p.lado + '" data-cod="' + a.codigo + '">' +
      '<td class="tbl-ck">' + App.ui.ckBtn(on, { label: 'Seleccionar a ' + a.nombre }) + '</td>' +
      '<td class="tbl__cell tbl__cell--num">' + a.codigo + '</td>' +
      '<td class="tbl__cell"><div class="dg-name"><span>' + esc(a.nombre) + '</span>' + (nuevo ? chip('info', '', 'Nuevo') : '') + '</div></td></tr>'
    );
  }

  function tabla(dg, p) {
    return (
      '<div class="tbl-box dg-list"><div class="tbl-scroll"><table class="tbl tbl--cells tbl--par" aria-label="Alumnos del ' + TXT[p.lado].label.toLowerCase() + '">' +
      '<colgroup><col class="dg-col-ck"><col class="dg-col-cod"><col></colgroup>' +
      '<thead><tr><th class="tbl-ck">' + App.ui.ckBtn(p.todos, { label: 'Seleccionar todos', click: 'dg.all:' + p.lado, disabled: !p.visibles.length }) + '</th>' +
      '<th>Código</th><th>Apellidos y Nombres</th></tr></thead><tbody>' +
      p.visibles.map((a) => fila(dg, p, a)).join('') + '</tbody></table></div>' +
      (p.visibles.length ? '' : '<div class="empty-state empty-state--sm">' + (p.lista.length ? 'Sin coincidencias' : 'Este grupo no tiene alumnos') + '</div>') +
      '</div>'
    );
  }

  function panel(dg, v, lado) {
    const p = v[lado];
    const t = TXT[lado];
    // El destino nunca ofrece el grupo elegido como origen.
    const grupos = v.promo.grupos.filter((g) => lado === 'o' || g.id !== dg.o.grupo);
    return (
      '<section class="module-card dg-panel" data-key="dg-' + lado + '" aria-label="' + t.label + '">' +
      '<div class="field"><label for="dg-g-' + lado + '">' + t.label + '</label>' +
      App.PSelect.render({
        id: 'dg-ps-' + lado, inputId: 'dg-g-' + lado, ariaLabel: t.label, value: dg[lado].grupo, options: App.PSelect.options('', grupos, 'id', 'id'),
        height: 44, onChange: 'dg.grupo:' + lado, disabled: v.pendientes > 0, placeholder: 'Selecciona un grupo',
      }) + '</div>' +
      (p.grupo
        ? chips(p) +
          '<div class="search dg-search"><span class="search__icon">' + App.icon('search', 16, { stroke: 'var(--zg-muted)' }) + '</span>' +
          '<input class="search__input" type="text" autocomplete="off" aria-label="' + t.buscar + '" placeholder="' + t.buscar + '" value="' + esc(dg[lado].q) + '" data-input="dg.q:' + lado + '"></div>' +
          tabla(dg, p) +
          '<p class="dg-count" aria-live="polite"><strong>' + alumnosTxt(p.lista.length) + '</strong> en total' + (p.nuevos ? ' <span class="dg-count__new">(+' + p.nuevos + ')</span>' : '') +
          (p.sel.length ? ' • ' + p.sel.length + (p.sel.length === 1 ? ' seleccionado' : ' seleccionados') : '') + '</p>'
        : '<div class="state-msg dg-panel__empty"><span class="state-msg__icon" aria-hidden="true">' + App.icon('user', 24) + '</span><p class="state-msg__text">' + t.vacio + '</p></div>') +
      '</section>'
    );
  }

  function controles(v) {
    const listo = !!(v.o.grupo && v.d.grupo);
    const btn = (lado, cls, icon, label) =>
      '<button type="button" class="btn btn--medium ' + cls + ' dg-move" title="' + label + '" aria-label="' + label + '" data-click="dg.move:' + lado + '"' +
      (listo && v[lado].sel.length ? '' : ' disabled') + '>' + App.icon(icon, 18) + '</button>';
    return (
      '<div class="dg-ctrl" data-key="dg-ctrl">' +
      btn('o', 'btn--primary', 'chevRight', 'Mover seleccionados al destino') +
      btn('d', 'btn--accent', 'chevLeft', 'Devolver seleccionados al origen') + '</div>'
    );
  }

  /* --------------------------------------------------------------- */
  /* Barra de guardado                                                 */
  /* --------------------------------------------------------------- */
  function barra(dg, v) {
    if (!v.pendientes) return '';
    const tramo = (n, de, a) => '<strong>' + alumnosTxt(n) + '</strong> ' + (n === 1 ? 'pendiente' : 'pendientes') + ' por trasladar de <strong>' + esc(de) + '</strong> a <strong>' + esc(a) + '</strong>';
    const tramos = [];
    if (v.d.nuevos) tramos.push(tramo(v.d.nuevos, dg.o.grupo, dg.d.grupo));
    if (v.o.nuevos) tramos.push(tramo(v.o.nuevos, dg.d.grupo, dg.o.grupo));
    return App.ui.saveBar({
      text: tramos.join(' · '), hint: 'Guarda o descarta los cambios para elegir otra promoción o grupo.',
      discard: ['Descartar cambios', 'dg.descartar'], save: ['Guardar distribución', 'dg.guardar'],
    });
  }

  function render() {
    const dg = cur();
    const v = vm(dg);
    return (
      '<div class="dg" data-key="distribucion-grupos">' +
      App.ui.crumbs(['Inicio', 'Matrícula'], 'Distribución entre grupos') +
      App.ui.pageHead('Distribución entre grupos', 'Traslada alumnos de un grupo a otro por capacidad de aula o solicitud del estudiante.') +
      contexto(dg, v) +
      (v.promo ? '<div class="dg-transfer" data-key="dg-transfer">' + panel(dg, v, 'o') + controles(v) + panel(dg, v, 'd') + '</div>' + barra(dg, v) : sinPromocion()) +
      '</div>'
    );
  }

  /* --------------------------------------------------------------- */
  /* Acciones                                                          */
  /* --------------------------------------------------------------- */
  const setPanel = (lado, patch) => upd({ [lado]: Object.assign({}, cur()[lado], patch) });
  const sinSel = (dg) => ({ o: Object.assign({}, dg.o, { sel: {} }), d: Object.assign({}, dg.d, { sel: {} }) });

  function mover(lado) {
    const dg = cur();
    const v = vm(dg);
    const de = v[lado];
    const a = v[lado === 'o' ? 'd' : 'o'];
    if (!de.grupo || !a.grupo || !de.sel.length) return;
    if (de.sel.length > a.libres) {
      App.feedback.show('error', a.libres <= 0 ? a.grupo.id + ' no tiene cupos' : 'Solo ' + (a.libres === 1 ? 'queda 1 cupo' : 'quedan ' + a.libres + ' cupos') + ' en ' + a.grupo.id);
      return;
    }
    const mov = Object.assign({}, dg.mov);
    // Quien vuelve a su grupo deja de estar pendiente.
    de.sel.forEach((x) => { if (mov[x.codigo]) delete mov[x.codigo]; else mov[x.codigo] = a.grupo.id; });
    upd(Object.assign(sinSel(dg), { mov: mov }));
  }

  App.actions.register({
    'dg.promo': (ctx) => {
      if (ctx.value !== cur().promo) upd({ promo: ctx.value, o: panelVacio(), d: panelVacio(), mov: {} });
    },
    'dg.grupo': (ctx) => {
      const dg = cur();
      if (dg[ctx.arg].grupo === ctx.value) return;
      const patch = { [ctx.arg]: panelVacio(ctx.value) };
      if (ctx.arg === 'o' && dg.d.grupo === ctx.value) patch.d = panelVacio();
      upd(patch);
    },
    'dg.q': (ctx) => setPanel(ctx.arg, { q: ctx.value }),
    'dg.row': (ctx) => {
      const sel = Object.assign({}, cur()[ctx.arg].sel);
      if (sel[ctx.data.cod]) delete sel[ctx.data.cod];
      else sel[ctx.data.cod] = true;
      setPanel(ctx.arg, { sel: sel });
    },
    /* «Seleccionar todos» actúa sobre los alumnos visibles según la búsqueda. */
    'dg.all': (ctx) => {
      const dg = cur();
      const p = vm(dg)[ctx.arg];
      const sel = Object.assign({}, dg[ctx.arg].sel);
      p.visibles.forEach((a) => { if (p.todos) delete sel[a.codigo]; else sel[a.codigo] = true; });
      setPanel(ctx.arg, { sel: sel });
    },
    'dg.move': (ctx) => mover(ctx.arg),
    'dg.descartar': () => {
      upd(Object.assign(sinSel(cur()), { mov: {} }));
      App.feedback.show('neutral', 'Cambios descartados', { icon: 'time-past' });
    },
    'dg.guardar': () => {
      const dg = cur();
      const v = vm(dg);
      if (!v.pendientes) return;
      const orden = (l) => l.slice().sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
      const promo = Object.assign({}, dg.guardados[dg.promo], { [v.o.grupo.id]: orden(v.o.lista), [v.d.grupo.id]: orden(v.d.lista) });
      upd(Object.assign(sinSel(dg), { mov: {}, guardados: Object.assign({}, dg.guardados, { [dg.promo]: promo }) }));
      App.feedback.show('success', 'Distribución guardada con éxito');
    },
  });

  App.distribucionGrupos = { render };
})();
