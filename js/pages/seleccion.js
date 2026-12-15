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
  const $ = (id) => document.getElementById(id);
  const root = $('sel-root');
  const q = (k) => root.querySelector('[data-k="' + k + '"]');

  /** Configuración de la transición. */
  const SPEED = 1; // 1x (opciones del diseño: 1x, 0.5x → 2, 0.25x → 4)
  const BG_HALF = true; // «Hasta la mitad de las cards» (alternativa: pantalla completa)

  /** Apariencia de cada pantalla de ingreso. */
  const OVERLAYS = {
    zegel: { bg: 'var(--gradient-sel-zegel-bg)', glow: 'var(--gradient-sel-zegel-glow)', logo: 'assets/img/zegel-white.svg', alt: 'Zegel', logoStyle: 'width:150px;height:auto', label: 'Ingresando a Zegel', fill: 'var(--gradient-sel-zegel-fill)' },
    idat: { bg: 'var(--gradient-sel-idat-bg)', glow: 'var(--gradient-sel-idat-glow)', logo: 'assets/img/logo-idat-white.png', alt: 'IDAT', logoStyle: 'height:120px;width:auto', label: 'Ingresando a IDAT', fill: 'var(--gradient-sel-idat-fill)' },
    ca: { bg: 'var(--gradient-sel-ca-bg)', glow: 'var(--gradient-sel-ca-glow)', logo: 'assets/img/logo-corriente.png', alt: 'Corriente Alterna', logoStyle: 'width:220px;height:auto', label: 'Ingresando a Corriente Alterna', fill: 'var(--gradient-sel-ca-fill)' },
    its: { bg: 'var(--gradient-sel-its-bg)', glow: 'var(--gradient-sel-its-glow)', logo: 'assets/img/logo-its-white.png', alt: 'ITS', logoStyle: 'width:220px;height:auto', label: 'Ingresando a ITS', fill: 'var(--gradient-sel-its-fill)' },
  };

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

  function overlayHtml(id) {
    const o = OVERLAYS[id];
    return (
      '<div class="sel-ov" data-k="' + id + '-overlay" style="background:' + o.bg + '">' +
      '<div class="sel-ov__glow" data-k="' + id + '-glow" style="background:' + o.glow + '"></div>' +
      '<div class="sel-ov__content" data-k="' + id + '-content">' +
      '<div class="sel-ov__logo-box"><img class="sel-ov__logo" data-k="' + id + '-logo" src="' + o.logo + '" alt="' + esc(o.alt) + '" style="' + o.logoStyle + '"></div>' +
      '<div class="sel-ov__bottom"><div class="sel-ov__label" data-k="' + id + '-label">' + esc(o.label) + '</div>' +
      '<div class="sel-ov__track" data-k="' + id + '-track"><div class="sel-ov__fill" data-k="' + id + '-fill" style="background:' + o.fill + '"></div></div></div>' +
      '</div></div>'
    );
  }

  const cards = App.data.instituciones.cards.filter((c) => App.access.canInst(c.id));
  $('sel-cards').innerHTML = cards.map(cardHtml).join('');
  $('sel-cards').style.setProperty('--sel-n', cards.length);
  $('sel-cards').style.setProperty('--sel-n2', Math.min(2, cards.length)); // tablet: hasta dos columnas
  $('sel-overlays').innerHTML = cards.map((c) => overlayHtml(c.id)).join('');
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

  /* ---------------------------------------------------------------- */
  /* Transición de ingreso                                              */
  /* ---------------------------------------------------------------- */
  function play(id) {
    if (phase !== 'select' || !App.access.canInst(id)) return;
    phase = 'playing';
    setUser(false);
    $('sel-dash-inner').innerHTML = '<iframe class="sel-dash__frame" src="gestion-academica.html?inst=' + id + '" title="Sistema ' + id + '"></iframe>';
    q(id + '-overlay').classList.add('is-live');

    const t = (ms) => ms * SPEED;
    const ease = 'cubic-bezier(.22,.8,.24,1)';
    const an = (k, kf, o) => {
      const el = q(k);
      if (el) anims.push(el.animate(kf, Object.assign({ fill: 'both', easing: ease }, o, { duration: t(o.duration), delay: t(o.delay || 0) })));
    };
    const p = (s) => id + '-' + s;

    an('select', [{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: 'linear' });
    an(p('overlay'), [{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: 'linear' });
    an(p('glow'), [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.6)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }], { duration: 700, delay: 200 });
    an(p('logo'), [{ opacity: 0, transform: 'scale(.86) translateY(8px)', filter: 'blur(6px)' }, { opacity: 1, transform: 'scale(1) translateY(0px)', filter: 'blur(0px)' }], { duration: 560, delay: 140, easing: 'cubic-bezier(.2,.8,.2,1)' });
    an(p('label'), [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'translateY(0px)' }], { duration: 300, delay: 460 });
    an(p('track'), [{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 500 });
    an(p('fill'), [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 620, delay: 500, easing: 'cubic-bezier(.4,0,.2,1)' });
    an(p('content'), [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.96)' }], { duration: 260, delay: 1140, easing: 'cubic-bezier(.5,0,.75,0)' });
    an(p('overlay'), [{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: 1200, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
    an('dashInner', [{ transform: 'scale(1.02)' }, { transform: 'scale(1)' }], { duration: 420, delay: 1160 });

    clearTimeout(doneT);
    doneT = setTimeout(() => {
      phase = 'done';
      $('sel-screen').hidden = true;
      q(id + '-overlay').classList.remove('is-live');
    }, t(1520));
  }

  function back() {
    clearTimeout(doneT);
    anims.forEach((a) => a.cancel());
    anims = [];
    phase = 'select';
    $('sel-screen').hidden = false;
    root.querySelectorAll('.sel-ov.is-live').forEach((el) => el.classList.remove('is-live'));
    $('sel-dash-inner').innerHTML = '';
  }

  $('sel-cards').addEventListener('click', (ev) => {
    const card = ev.target.closest('[data-inst]');
    if (card) play(card.getAttribute('data-inst'));
  });
  $('sel-cards').addEventListener('keydown', (ev) => {
    const card = ev.target.closest('[data-inst]');
    if (card && (ev.key === 'Enter' || ev.key === ' ')) {
      ev.preventDefault();
      play(card.getAttribute('data-inst'));
    }
  });
  window.addEventListener('message', (e) => {
    if (e && e.data && e.data.type === 'inl-back') back();
    if (e && e.data && e.data.type === 'inl-logout') salir();
  });
})();
