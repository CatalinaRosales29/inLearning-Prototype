/**
 * Selección de institución: tarjetas, menú de usuario y transición animada (Web Animations API)
 * hacia el sistema de Gestión Académica de la institución, cargado en un iframe.
 * El sistema avisa con postMessage({ type: 'inl-back' }) para volver a esta pantalla.
 * En Angular: SeleccionInstitucionComponent + AnimationBuilder.
 */
(function () {
  'use strict';
  const App = window.App;
  const esc = App.esc;
  // Sin sesión no se muestra nada: se vuelve al login.
  const perfil = App.access.perfil();
  if (!perfil) {
    window.location.replace('index.html');
    return;
  }
  App.access.vigilarSesion();
  // Si se edita el rol o la cuenta en otra pestaña, se vuelven a calcular instituciones y accesos.
  // El evento también llega cuando guarda el sistema abierto en el iframe (Configuración › Usuarios
  // o Roles): mientras esté abierto no se recarga (lo sacaría de su vista); se recarga al volver.
  let recargarAlVolver = false;
  window.addEventListener('storage', (e) => {
    if (e.key !== App.db.KEYS.roles && e.key !== App.db.KEYS.usuarios) return;
    if (phase === 'select') window.location.reload();
    else recargarAlVolver = true;
  });
  const $ = (id) => document.getElementById(id);
  const root = $('sel-root');
  const q = (k) => root.querySelector('[data-k="' + k + '"]');

  /* Opacidad de la capa oscura del fondo (Configuración › Visualización): 0–100, 100 = velo original.
     Se aplica al cargar y en tiempo real cuando cambia desde otra pestaña o desde el sistema en el iframe. */
  const KEY_VELO = 'inlearning.ui.seleccionVelo';
  function aplicarVelo() {
    const n = Math.round(Number(App.storage.get(KEY_VELO)));
    const pct = App.storage.get(KEY_VELO) === null || !isFinite(n) ? 100 : Math.min(100, Math.max(0, n));
    root.style.setProperty('--sel-velo', String(pct / 100));
  }
  aplicarVelo();
  window.addEventListener('storage', (e) => { if (e.key === KEY_VELO || e.key === null) aplicarVelo(); });

  /* Estilo visual (Configuración › Visualización): clasico | diagonal | panoramico. Solo cambia el aspecto. */
  const KEY_VISTA = 'inlearning.ui.seleccionVista';
  const LOGO_OSCURO = 'assets/img/logo-inlearning.png'; // el panorámico tiene encabezado claro
  const logo = root.querySelector('.sel-head__logo');
  const LOGO_BLANCO = logo.getAttribute('src');
  function aplicarVista() {
    const v = App.storage.get(KEY_VISTA);
    const vista = v === 'diagonal' || v === 'panoramico' ? v : 'clasico';
    root.setAttribute('data-vista', vista);
    logo.setAttribute('src', vista === 'panoramico' ? LOGO_OSCURO : LOGO_BLANCO);
  }
  aplicarVista();
  window.addEventListener('storage', (e) => { if (e.key === KEY_VISTA || e.key === null) aplicarVista(); });

  /** Configuración de la transición. */
  const BG_HALF = true; // «Hasta la mitad de las cards» (alternativa: pantalla completa)

  let phase = 'select';
  let anims = [];
  let doneT = null;

  /* ---------------------------------------------------------------- */
  /* Render inicial                                                     */
  /* ---------------------------------------------------------------- */
  /** Solo se cuentan las sedes asignadas al perfil. */
  function sedes(inst) {
    const n = App.access.sedesDe(inst).length;
    return n + (n === 1 ? ' sede' : ' sedes');
  }

  function cardHtml(c) {
    return (
      '<div class="inst-card" role="button" tabindex="0" data-inst="' + c.id + '" style="--col:' + c.col + ';--ring:' + c.ring + ';--tint:' + c.tint + ';--glow:' + c.glow + '">' +
      '<div class="inst-card__media"><div class="inst-card__img" role="img" aria-label="' + esc(c.name) + '" style="background-image:url(' + c.img + ')"></div></div>' +
      '<div class="inst-card__body"><div class="inst-card__name">' + esc(c.name) + '</div>' +
      '<div class="inst-card__desc">' + esc(c.desc) + '</div><div class="inst-card__spacer"></div>' +
      '<div class="inst-card__meta"><span>' + App.icon('book', 13) + esc(c.car) + '</span><span>' + App.icon('pin', 13) + sedes(c.id) + '</span></div></div>' +
      '<div class="inst-card__foot"><span class="inst-card__go">Ingresar</span><span class="inst-card__circle">' + App.icon('arrowRight', 14) + '</span></div>' +
      '</div>'
    );
  }

  const cards = App.data.instituciones.cards.filter((c) => App.access.canInst(c.id));
  $('sel-cards').innerHTML = cards.map(cardHtml).join('');
  $('sel-cards').style.setProperty('--sel-n', cards.length);
  $('sel-cards').style.setProperty('--sel-n2', Math.min(2, cards.length)); // tablet: hasta dos columnas
  $('sel-overlays').innerHTML = cards.map((c) => c.id).concat('inl').map(App.ingreso.html).join('');
  $('sel-name').textContent = perfil.nombre;
  $('sel-role').textContent = perfil.label;
  $('sel-menu-name').textContent = perfil.nombre;
  $('sel-menu-role').textContent = perfil.label;
  $('sel-avatar').textContent = perfil.nombre.split(' ').map((x) => x[0]).join('');
  $('sel-title').textContent = 'Hola, ' + perfil.nombre.split(' ')[0];
  App.fillIcons();

  /* ---------------------------------------------------------------- */
  /* Escalado del escenario 1366×768 (solo escritorio y laptop; en tablet
     y móvil seleccion.css usa una distribución fluida sin escalar)      */
  /* ---------------------------------------------------------------- */
  function onResize() {
    const s = Math.min(1, window.innerWidth / 1366, window.innerHeight / 768);
    root.style.setProperty('--sel-scale', s);
    root.style.setProperty('--sel-bg-h', BG_HALF ? Math.round(470 * s) + 'px' : '100%');
    root.style.setProperty('--sel-line-top', Math.round(72 * s) + 'px');
  }
  window.addEventListener('resize', onResize);
  onResize();

  /* ---------------------------------------------------------------- */
  /* Menú de usuario                                                    */
  /* ---------------------------------------------------------------- */
  function setUser(open) {
    $('sel-menu').hidden = !open;
    $('sel-user').classList.toggle('is-open', open);
    $('sel-user').setAttribute('aria-expanded', String(open));
  }
  $('sel-user').addEventListener('click', () => setUser($('sel-menu').hidden));
  $('sel-scrim').addEventListener('click', () => setUser(false));
  function salir() {
    App.access.logout();
    window.location.href = 'index.html';
  }
  $('sel-logout').addEventListener('click', salir);
  // Configuración general (sin institución): solo los perfiles con ese módulo.
  $('sel-config').hidden = !App.access.canTab('Configuración');
  $('sel-config').addEventListener('click', () => play('inl', 'configuracion.html', 'Configuración general'));
  // Ctrl, Mayús o botón central siguen abriendo el enlace en otra pestaña.
  root.querySelector('.sel-dir').addEventListener('click', (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
    ev.preventDefault();
    play('inl', 'dashboard-direccion.html', 'Dashboard de dirección');
  });

  /* ---------------------------------------------------------------- */
  /* Transición de ingreso                                              */
  /* ---------------------------------------------------------------- */
  /** id: pantalla de ingreso · src y titulo: página que se abre debajo. */
  function play(id, src, titulo) {
    if (phase !== 'select') return;
    phase = 'playing';
    setUser(false);
    $('sel-dash-inner').innerHTML = '<iframe class="sel-dash__frame" src="' + src + '" title="' + esc(titulo) + '"></iframe>';
    anims = App.ingreso.animar(root, id);

    clearTimeout(doneT);
    doneT = setTimeout(() => {
      phase = 'done';
      $('sel-screen').hidden = true;
      q(id + '-overlay').classList.remove('is-live');
    }, App.ingreso.DURACION);
  }

  function back() {
    // Roles o usuarios cambiaron mientras el sistema estaba abierto: se recalculan las tarjetas.
    if (recargarAlVolver) return window.location.reload();
    clearTimeout(doneT);
    anims.forEach((a) => a.cancel());
    anims = [];
    phase = 'select';
    $('sel-screen').hidden = false;
    root.querySelectorAll('.sel-ov.is-live').forEach((el) => el.classList.remove('is-live'));
    $('sel-dash-inner').innerHTML = '';
  }

  function ingresar(inst) {
    if (App.access.canInst(inst)) play(inst, 'gestion-academica.html?inst=' + inst, 'Sistema ' + inst);
  }
  $('sel-cards').addEventListener('click', (ev) => {
    const card = ev.target.closest('[data-inst]');
    if (card) ingresar(card.getAttribute('data-inst'));
  });
  $('sel-cards').addEventListener('keydown', (ev) => {
    const card = ev.target.closest('[data-inst]');
    if (card && (ev.key === 'Enter' || ev.key === ' ')) {
      ev.preventDefault();
      ingresar(card.getAttribute('data-inst'));
    }
  });
  window.addEventListener('message', (e) => {
    if (e && e.data && e.data.type === 'inl-back') back();
    if (e && e.data && e.data.type === 'inl-logout') salir();
  });

  // Se llega desde el login: termina aquí la transición que empezó allí.
  // El velo del <head> cubre desde el primer cuadro; aquí, ya pintada la pantalla, se desvanece (CSS, 300 ms).
  if (window.location.hash === '#ingreso') {
    const html = document.documentElement;
    requestAnimationFrame(() => requestAnimationFrame(() => html.classList.add('sel-listo')));
    html.addEventListener('animationend', function fin() {
      html.classList.remove('sel-llegada', 'sel-listo');
      html.removeEventListener('animationend', fin);
    });
    try { window.history.replaceState(null, '', window.location.pathname); } catch (e) { window.location.hash = ''; }
  }
})();
