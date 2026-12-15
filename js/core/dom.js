/**
 * Utilidades de plantillas y renderizado.
 *
 * - esc / attr / cx / when / list: helpers para construir HTML con template strings.
 * - morph: aplica un HTML nuevo sobre un nodo existente modificando solo lo que cambió
 *   (conserva foco, cursor de los inputs, :hover y permite que las transiciones CSS se animen).
 *
 * En Angular esto lo resuelve el motor de plantillas; aquí es el equivalente mínimo.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});

  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

  /** Escapa texto para insertarlo en HTML. */
  App.esc = function (value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ESC[c]);
  };

  /** Une clases CSS ignorando valores falsos. */
  App.cx = function () {
    return Array.prototype.filter.call(arguments, Boolean).join(' ');
  };

  /** Atributo opcional: devuelve '' si el valor es null/false. */
  App.attr = function (name, value) {
    if (value == null || value === false) return '';
    if (value === true) return ' ' + name;
    return ' ' + name + '="' + App.esc(value) + '"';
  };

  /** Render condicional (equivalente a *ngIf). */
  App.when = function (cond, html) {
    if (!cond) return '';
    return typeof html === 'function' ? html() : html;
  };

  /** Render de listas (equivalente a *ngFor). */
  App.list = function (items, fn) {
    return (items || []).map(fn).join('');
  };

  /* ------------------------------------------------------------------ */
  /* morph                                                               */
  /* ------------------------------------------------------------------ */

  function keyOf(node) {
    return node.nodeType === 1 ? node.getAttribute('data-key') : null;
  }

  function isSame(a, b) {
    return a.nodeType === b.nodeType && a.nodeName === b.nodeName && keyOf(a) === keyOf(b);
  }

  function syncAttributes(from, to) {
    const toAttrs = to.attributes;
    for (let i = 0; i < toAttrs.length; i++) {
      const a = toAttrs[i];
      if (from.getAttribute(a.name) !== a.value) from.setAttribute(a.name, a.value);
    }
    const fromAttrs = from.attributes;
    for (let i = fromAttrs.length - 1; i >= 0; i--) {
      const name = fromAttrs[i].name;
      if (!to.hasAttribute(name)) from.removeAttribute(name);
    }
  }

  function patchNode(from, to) {
    if (from.nodeType === 3 || from.nodeType === 8) {
      if (from.nodeValue !== to.nodeValue) from.nodeValue = to.nodeValue;
      return;
    }
    syncAttributes(from, to);
    const tag = from.nodeName;
    if (tag === 'TEXTAREA') {
      const v = to.textContent;
      if (from.value !== v) from.value = v;
      return;
    }
    if (tag === 'INPUT') {
      const v = to.getAttribute('value') || '';
      if (from.type === 'checkbox' || from.type === 'radio') from.checked = to.hasAttribute('checked');
      else if (from.value !== v) from.value = v;
    }
    patchChildren(from, to);
  }

  function patchChildren(from, to) {
    let f = from.firstChild;
    let t = to.firstChild;
    while (t) {
      const nextT = t.nextSibling;
      if (!f) {
        from.appendChild(t);
      } else if (isSame(f, t)) {
        patchNode(f, t);
        f = f.nextSibling;
      } else {
        // Busca un nodo con la misma clave más adelante (listas con data-key).
        let match = null;
        if (keyOf(t) != null) {
          let m = f.nextSibling;
          while (m && !isSame(m, t)) m = m.nextSibling;
          match = m;
        }
        if (match) {
          from.insertBefore(match, f);
          patchNode(match, t);
        } else if (keyOf(t) != null) {
          from.insertBefore(t, f);
        } else {
          const nextF = f.nextSibling;
          from.replaceChild(t, f);
          f = nextF;
        }
      }
      t = nextT;
    }
    while (f) {
      const n = f.nextSibling;
      from.removeChild(f);
      f = n;
    }
  }

  /** Reemplaza el contenido de `root` por `html` modificando solo las diferencias. */
  App.morph = function (root, html) {
    const tpl = document.createElement('template');
    tpl.innerHTML = html;
    patchChildren(root, tpl.content);
  };
})();
