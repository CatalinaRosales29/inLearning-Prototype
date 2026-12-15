/**
 * Store de estado mínimo (equivalente a un servicio con BehaviorSubject en Angular).
 *
 *   const store = App.createStore(initialState);
 *   store.get()                 -> estado actual
 *   store.set({ a: 1 })         -> mezcla superficial y re-render en el siguiente frame
 *   store.set(s => ({ ... }))   -> patch calculado a partir del estado actual
 *   store.use((prev, next) => patch | null)  -> reglas derivadas (p. ej. reiniciar paginación)
 *   store.subscribe(fn)         -> se ejecuta después de cada cambio (agrupado por frame)
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});

  App.createStore = function (initial) {
    let state = initial;
    const subscribers = [];
    const middlewares = [];
    let scheduled = false;

    function flush() {
      scheduled = false;
      subscribers.forEach((fn) => fn(state));
    }

    function schedule() {
      if (scheduled) return;
      scheduled = true;
      window.requestAnimationFrame(flush);
    }

    function set(patch) {
      const p = typeof patch === 'function' ? patch(state) : patch;
      if (!p) return;
      const prev = state;
      state = Object.assign({}, state, p);
      middlewares.forEach((mw) => {
        const extra = mw(prev, state);
        if (extra) state = Object.assign({}, state, extra);
      });
      schedule();
    }

    return {
      get: () => state,
      set,
      use: (fn) => middlewares.push(fn),
      subscribe: (fn) => subscribers.push(fn),
      /** Fuerza un render inmediato (útil al iniciar). */
      flush,
    };
  };
})();
