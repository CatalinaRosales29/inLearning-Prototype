/**
 * Login inLearning · Diseño 1 / Diseño 2 / Diseño 3.
 * El Diseño 3 reutiliza el Diseño 2 (html.login-d2) y lo lleva a pantalla completa (html.login-d3).
 * El diseño se elige en Configuración (App.loginDiseno, clave inlearning.ui.loginDiseno) y se aplica
 * con la clase html.login-d2 (el <head> de index.html la pone antes de pintar). Este script:
 *   - cambia de diseño al instante si se cambia en Configuración desde otra pestaña (evento storage);
 *   - ?diseno=1|2 en la URL fuerza un diseño para previsualizarlo;
 *   - Diseño 2: carrusel del panel izquierdo, «Recordar sesión» (recuerda el Perfil de acceso) y el
 *     Perfil de acceso oculto al inicio, que se muestra u oculta con la tecla B (fuera de los campos).
 * La validación, el Perfil de acceso y el ingreso siguen en login.js, compartidos por ambos diseños.
 * En Angular: LoginComponent con dos plantillas (o LoginD1/LoginD2) sobre el mismo FormGroup.
 */
(function () {
  'use strict';
  const KEY = 'inlearning.ui.loginDiseno';
  const KEY_RECORDAR = 'inlearning.login.recordarPerfil';
  const root = document.documentElement;
  const forzado = new URLSearchParams(window.location.search).get('diseno');

  const leer = (k) => { try { return window.localStorage.getItem(k); } catch (e) { return null; } };
  const guardar = (k, v) => { try { if (v == null) window.localStorage.removeItem(k); else window.localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } };

  /* ---------- Diseño activo (cambio dinámico, sin recargar) ---------- */
  function aplicar(d) {
    const d2 = d === 'd2' || d === 'd3';
    root.classList.toggle('login-d2', d2);
    root.classList.toggle('login-d3', d === 'd3');
    // Tokens del Design System (botón primario, acentos) del tema inLearning: solo en el Diseño 2.
    if (d2) root.setAttribute('data-theme', 'inlearning'); else root.removeAttribute('data-theme');
    if (d2) iniciarCarrusel(); else detenerCarrusel();
  }
  window.addEventListener('storage', (ev) => {
    if (ev.key === KEY && !forzado) aplicar(ev.newValue);
  });

  /* ---------- Carrusel del panel izquierdo (Diseño 2) ---------- */
  const slides = Array.from(document.querySelectorAll('.l2-slide'));
  const dots = Array.from(document.querySelectorAll('.l2-dot'));
  const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let actual = 0;
  let timer = null;

  function ir(i) {
    actual = (i + slides.length) % slides.length;
    slides.forEach((s, k) => s.classList.toggle('is-on', k === actual));
    dots.forEach((d, k) => { d.classList.toggle('is-on', k === actual); d.setAttribute('aria-selected', String(k === actual)); });
  }
  function iniciarCarrusel() {
    detenerCarrusel();
    if (!reducido && slides.length > 1) timer = window.setInterval(() => ir(actual + 1), 6000);
  }
  function detenerCarrusel() {
    if (timer) window.clearInterval(timer);
    timer = null;
  }
  dots.forEach((d) => d.addEventListener('click', () => { ir(Number(d.dataset.slide)); iniciarCarrusel(); }));
  const art = document.querySelector('.l2-art');
  if (art) {
    art.addEventListener('mouseenter', detenerCarrusel);
    art.addEventListener('mouseleave', () => { if (root.classList.contains('login-d2')) iniciarCarrusel(); });
  }

  /* ---------- Recordar sesión (Diseño 2): recuerda el Perfil de acceso elegido ---------- */
  const form = document.getElementById('login-form');
  const perfil = document.getElementById('il-perfil');
  const recordar = document.getElementById('il-recordar');
  const guardado = leer(KEY_RECORDAR);
  if (recordar && perfil && guardado && Array.from(perfil.options).some((o) => o.value === guardado)) {
    recordar.checked = true;
    perfil.value = guardado;
    perfil.dispatchEvent(new Event('change')); // login.js actualiza correo y alcance
  }
  if (form && recordar) {
    form.addEventListener('submit', () => {
      if (!root.classList.contains('login-d2')) return;
      guardar(KEY_RECORDAR, recordar.checked ? perfil.value : null);
    }, true);
  }

  /* ---------- Perfil de acceso (Diseño 2): oculto al inicio; B / b lo muestra u oculta ---------- */
  const bloquePerfil = document.getElementById('il-perfil-bloque');
  document.addEventListener('keydown', (ev) => {
    if (!bloquePerfil || !root.classList.contains('login-d2')) return;
    if (ev.key !== 'b' && ev.key !== 'B') return;
    if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.repeat) return;
    // No interfiere al escribir en el correo, la contraseña o el propio combobox.
    const t = ev.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    bloquePerfil.classList.toggle('is-open');
  });

  aplicar(root.classList.contains('login-d3') ? 'd3' : root.classList.contains('login-d2') ? 'd2' : 'd1');
})();
