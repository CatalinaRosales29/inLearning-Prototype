/**
 * PSelect — desplegable propio (equivale a PSelect.dc.html / p-select de PrimeNG).
 *
 * Uso en una plantilla:
 *   App.PSelect.render({
 *     id: 'dash-periodo',                  // único en la pantalla
 *     value: '2026-II',
 *     options: App.PSelect.options('2026-II=2026-II|2026-I=2026-I'),
 *     onChange: 'dash.periodo',            // acción registrada: recibe ctx.value
 *     size: 'sm' | 'md' | 'lg' (36 / 44 / 52 px; por defecto md), placeholder, disabled, borderColor, inputId, ariaLabel,
 *     search: true                         // opcional: campo «Buscar…» dentro del panel
 *   })
 *
 * Teclado: flechas, Enter / Espacio, Esc, Tab. El panel se posiciona fijo (arriba o abajo).
 * Estado interno (abierto, foco, posición) en store.psOpen.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;

  const registry = {}; // id -> { options, value, onChange, disabled }
  let lastFocus = null;

  const store = () => App.ctx.store;

  /** Convierte «valor=Etiqueta|…» + lista (strings u objetos) en [{value,label}]. */
  function options(fixed, list, valueKey, labelKey) {
    const fx = String(fixed || '')
      .split('|')
      .filter(Boolean)
      .map((x) => {
        const i = x.indexOf('=');
        return i < 0 ? { value: x, label: x } : { value: x.slice(0, i), label: x.slice(i + 1) };
      });
    const ls = (list || []).map((o) =>
      o && typeof o === 'object'
        ? { value: String(o[valueKey || 'value']), label: String(o[labelKey || 'label']) }
        : { value: String(o), label: String(o) }
    );
    return fx.concat(ls);
  }

  /** Opciones visibles (filtradas por el texto del buscador, si lo hay) con su índice original. */
  function visible(id) {
    const reg = registry[id];
    const st = store().get().psOpen;
    const q = st && st.id === id && reg && reg.search ? App.format.norm(st.q || '') : '';
    return (reg ? reg.options : [])
      .map((o, i) => ({ o: o, i: i }))
      .filter((x) => !q || App.format.norm(x.o.label).includes(q));
  }

  function selIndex(opts, value) {
    const v = value == null ? '' : String(value);
    return opts.findIndex((o) => o.value === v);
  }

  function boxOf(id) {
    return document.querySelector('[data-ps="' + id + '"] .ps__box');
  }

  function place(id) {
    const r = boxOf(id);
    const reg = registry[id];
    if (!r || !reg) return null;
    const b = r.getBoundingClientRect();
    const n = reg.options.length;
    const h = Math.min(Math.max(n, 1) * (App.responsive.menuPanel() ? 44 : 38) + 10, 250) + (reg.search ? 52 : 0);
    const below = window.innerHeight - b.bottom;
    const up = below < h + 8 && b.top > below;
    return {
      left: b.left,
      width: b.width,
      max: Math.max(100, Math.round((up ? b.top : below) - 16 - (reg.search ? 52 : 0))),
      top: up ? null : b.bottom + 2,
      bottom: up ? window.innerHeight - b.top + 2 : null,
    };
  }

  function open(id) {
    const reg = registry[id];
    if (!reg || reg.disabled) return;
    store().set({ psOpen: { id: id, q: '', focus: Math.max(selIndex(reg.options, reg.value), 0), pos: place(id) } });
    if (reg.search) requestAnimationFrame(() => { const el = document.getElementById('ps-q-' + id); if (el) el.focus(); });
  }

  function close() {
    if (store().get().psOpen) store().set({ psOpen: null });
  }

  function pick(id, idx) {
    const reg = registry[id];
    if (!reg) return;
    const o = reg.options[idx];
    store().set({ psOpen: null });
    if (o && reg.onChange) App.actions.run(reg.onChange, { value: o.value });
  }

  function render(p) {
    const opts = p.options || [];
    registry[p.id] = { options: opts, value: p.value, onChange: p.onChange, disabled: !!p.disabled, search: !!p.search };
    const st = store().get().psOpen;
    const isOpen = !!st && st.id === p.id && !p.disabled;
    const si = selIndex(opts, p.value);
    const hasVal = si >= 0;
    const label = hasVal ? opts[si].label : p.placeholder || ' ';
    const customBorder = p.borderColor && !/--zg-field/.test(p.borderColor);
    // Escala única de 3 tamaños. `height` (numérico) se mantiene por compatibilidad y se traduce a la variante más cercana.
    const size = p.size || (p.height ? (p.height <= 38 ? 'sm' : p.height >= 50 ? 'lg' : 'md') : 'md');
    const boxStyle = customBorder ? 'border-color:' + p.borderColor : '';

    let overlay = '';
    if (isOpen) {
      const pos = st.pos || {};
      const style =
        'left:' + (pos.left || 0) + 'px;min-width:' + (pos.width || 0) + 'px;top:' +
        (pos.top == null ? 'auto' : pos.top + 'px') + ';bottom:' + (pos.bottom == null ? 'auto' : pos.bottom + 'px') + (pos.max ? ';--ps-max:' + pos.max + 'px' : '');
      const vis = p.search ? visible(p.id) : opts.map((o, i) => ({ o: o, i: i }));
      overlay =
        '<div class="ps__overlay" data-pc-section="overlay" data-mousedown="ps.keep" style="' + style + '">' +
        (p.search
          ? '<div class="ps__search"><span class="ps__search-icon">' + App.icon('search', 14) + '</span>' +
            '<input id="ps-q-' + esc(p.id) + '" class="ps__search-input" type="text" autocomplete="off" placeholder="Buscar…" aria-label="Buscar opción"' +
            ' value="' + esc(st.q || '') + '" data-input="ps.q" data-keydown="ps.key" data-blur="ps.blur" data-ps-id="' + esc(p.id) + '"></div>'
          : '') +
        '<ul class="ps__list" role="listbox">' +
        vis
          .map((x, k) => {
            const o = x.o;
            const i = x.i;
            const cls = App.cx('ps__opt', i === si && 'is-sel', k === st.focus && 'is-focus');
            return (
              '<li role="option" class="' + cls + '" aria-selected="' + (i === si) + '" data-mousedown="ps.pick" data-enter="ps.hover" data-ps-id="' +
              esc(p.id) + '" data-idx="' + i + '" data-k="' + k + '">' + esc(o.label) + '</li>'
            );
          })
          .join('') +
        (vis.length ? '' : '<li class="ps__empty">' + (opts.length ? 'Sin coincidencias' : 'No hay opciones disponibles') + '</li>') +
        '</ul></div>';
    }

    return (
      '<div class="' + App.cx('ps', size !== 'md' && 'ps--' + size, isOpen && 'is-open', p.disabled && 'is-disabled') + '" data-pc-name="select" data-ps="' + esc(p.id) + '">' +
      '<div class="ps__box" role="combobox"' +
      App.attr('id', p.inputId) +
      App.attr('aria-label', p.ariaLabel) +
      ' tabindex="' + (p.disabled ? -1 : 0) + '" aria-expanded="' + isOpen + '" aria-disabled="' + !!p.disabled +
      '" data-click="ps.toggle" data-keydown="ps.key" data-blur="ps.blur" data-ps-id="' + esc(p.id) + '" style="' + boxStyle + '">' +
      '<span class="' + App.cx('ps__label', !hasVal && 'is-placeholder') + '" data-pc-section="label">' + esc(label) + '</span>' +
      '<span class="ps__arrow" data-pc-section="dropdown">' + App.icon('angle-small-down', 14) + '</span>' +
      '</div>' + overlay + '</div>'
    );
  }

  /** Corre el panel hacia la izquierda si sus opciones son más anchas que el espacio hasta el borde. */
  function encajar(id) {
    const ov = document.querySelector('[data-ps="' + id + '"] .ps__overlay');
    if (!ov) return;
    const r = ov.getBoundingClientRect();
    const sobra = r.right - (document.documentElement.clientWidth - 8);
    if (sobra > 0) ov.style.left = Math.max(8, r.left - sobra) + 'px';
  }

  /** Mantiene visible la opción enfocada al navegar con teclado. */
  function afterRender() {
    const st = store().get().psOpen;
    if (st) encajar(st.id);
    const f = st ? st.id + ':' + st.focus : null;
    if (!st || f === lastFocus) {
      lastFocus = f;
      return;
    }
    lastFocus = f;
    const ul = document.querySelector('[data-ps="' + st.id + '"] .ps__list');
    const li = ul && ul.children[st.focus];
    if (!li) return;
    if (li.offsetTop < ul.scrollTop) ul.scrollTop = li.offsetTop - 4;
    else if (li.offsetTop + li.offsetHeight > ul.scrollTop + ul.clientHeight)
      ul.scrollTop = li.offsetTop + li.offsetHeight - ul.clientHeight + 4;
  }

  function onKey(ctx) {
    const id = ctx.data.psId;
    const reg = registry[id];
    if (!reg || reg.disabled) return;
    const e = ctx.ev;
    const st = store().get().psOpen;
    const isOpen = !!st && st.id === id;
    const vis = visible(id);
    const inSearch = ctx.el && ctx.el.classList && ctx.el.classList.contains('ps__search-input');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) return open(id);
      const d = e.key === 'ArrowDown' ? 1 : -1;
      store().set({ psOpen: Object.assign({}, st, { focus: Math.min(Math.max(st.focus + d, 0), Math.max(vis.length - 1, 0)) }) });
    } else if (e.key === 'Enter' || (e.key === ' ' && !inSearch)) {
      e.preventDefault();
      if (!isOpen) return open(id);
      if (vis[st.focus]) pick(id, vis[st.focus].i);
    } else if (e.key === 'Escape') {
      if (isOpen) {
        e.preventDefault();
        close();
      }
    } else if (e.key === 'Tab') {
      if (isOpen) close();
    }
  }

  App.actions.register({
    'ps.toggle': (ctx) => {
      const st = store().get().psOpen;
      if (st && st.id === ctx.data.psId) close();
      else open(ctx.data.psId);
    },
    'ps.key': onKey,
    'ps.blur': (ctx) => {
      const st = store().get().psOpen;
      // El foco que pasa entre la caja y el buscador del mismo select no lo cierra.
      const to = ctx.ev && ctx.ev.relatedTarget;
      const root = document.querySelector('[data-ps="' + ctx.data.psId + '"]');
      if (to && root && root.contains(to)) return;
      if (st && st.id === ctx.data.psId) close();
    },
    'ps.keep': (ctx) => {
      if (ctx.ev.target && ctx.ev.target.classList && ctx.ev.target.classList.contains('ps__search-input')) return;
      ctx.ev.preventDefault();
    },
    'ps.q': (ctx) => {
      const st = store().get().psOpen;
      if (st) store().set({ psOpen: Object.assign({}, st, { q: ctx.value, focus: 0 }) });
    },
    'ps.pick': (ctx) => {
      ctx.ev.preventDefault();
      pick(ctx.data.psId, Number(ctx.data.idx));
    },
    'ps.hover': (ctx) => {
      const st = store().get().psOpen;
      const i = Number(ctx.data.idx);
      const k = ctx.data.k != null ? Number(ctx.data.k) : i;
      if (st && st.focus !== k) store().set({ psOpen: Object.assign({}, st, { focus: k }) });
    },
  });

  /** Listeners globales: cerrar al hacer clic fuera y reubicar al hacer scroll. */
  function initGlobal() {
    document.addEventListener(
      'mousedown',
      (e) => {
        const st = store().get().psOpen;
        if (!st) return;
        const root = document.querySelector('[data-ps="' + st.id + '"]');
        if (root && root.contains(e.target)) return;
        close();
      },
      true
    );
    const reposition = (e) => {
      const st = store().get().psOpen;
      if (!st) return;
      const ov = document.querySelector('[data-ps="' + st.id + '"] .ps__overlay');
      if (ov && e && e.target && e.target.nodeType === 1 && ov.contains(e.target)) return;
      store().set({ psOpen: Object.assign({}, st, { pos: place(st.id) }) });
    };
    window.addEventListener('scroll', reposition, true);
    window.addEventListener('resize', reposition);
  }

  App.PSelect = { render, options, afterRender, initGlobal, close };
})();
