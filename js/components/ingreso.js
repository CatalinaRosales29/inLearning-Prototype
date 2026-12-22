/**
 * Transición de ingreso con la marca (Web Animations API): la misma para cada institución y para inLearning.
 * La usan el selector (js/pages/seleccion.js) y el login (js/pages/login.js). Estilos: css/components/ingreso.css.
 * En Angular: un componente <app-ingreso> con AnimationBuilder.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const SPEED = 1; // 1x (opciones del diseño: 1x, 0.5x → 2, 0.25x → 4)
  const t = (ms) => ms * SPEED;

  /** Apariencia de cada pantalla de ingreso. */
  const OVERLAYS = {
    zegel: { logo: 'assets/img/zegel-white.svg', alt: 'Zegel', logoStyle: 'width:150px;height:auto', label: 'Ingresando a Zegel' },
    idat: { logo: 'assets/img/logo-idat-white.png', alt: 'IDAT', logoStyle: 'height:120px;width:auto', label: 'Ingresando a IDAT' },
    ca: { logo: 'assets/img/logo-corriente.png', alt: 'Corriente Alterna', logoStyle: 'width:220px;height:auto', label: 'Ingresando a Corriente Alterna' },
    its: { logo: 'assets/img/logo-its-white.png', alt: 'ITS', logoStyle: 'width:220px;height:auto', label: 'Ingresando a ITS' },
    inl: { logo: 'assets/img/logo-inlearning-escuelas-white.webp', alt: 'inLearning', logoStyle: 'width:240px;height:auto', label: 'Ingresando a inLearning' },
  };

  function html(id) {
    const o = OVERLAYS[id];
    const g = (parte) => 'var(--gradient-sel-' + id + '-' + parte + ')';
    return (
      '<div class="sel-ov" data-k="' + id + '-overlay" style="background:' + g('bg') + '">' +
      '<div class="sel-ov__glow" data-k="' + id + '-glow" style="background:' + g('glow') + '"></div>' +
      '<div class="sel-ov__content" data-k="' + id + '-content">' +
      '<div class="sel-ov__logo-box"><img class="sel-ov__logo" data-k="' + id + '-logo" src="' + o.logo + '" alt="' + App.esc(o.alt) + '" style="' + o.logoStyle + '"></div>' +
      '<div class="sel-ov__bottom"><div class="sel-ov__label" data-k="' + id + '-label">' + App.esc(o.label) + '</div>' +
      '<div class="sel-ov__track" data-k="' + id + '-track"><div class="sel-ov__fill" data-k="' + id + '-fill" style="background:' + g('fill') + '"></div></div></div>' +
      '</div></div>'
    );
  }

  const elemento = (root) => (k) => root.querySelector('[data-k="' + k + '"]');

  /**
   * Muestra la pantalla de ingreso y devuelve sus animaciones (para cancelarlas al volver).
   * quedarse: el fondo no se desvanece, porque el destino es otra página (App.ingreso.llegada lo termina allí).
   */
  function animar(root, id, quedarse) {
    const q = elemento(root);
    const anims = [];
    const ease = 'cubic-bezier(.22,.8,.24,1)';
    const an = (k, kf, o) => {
      const el = q(k);
      if (el) anims.push(el.animate(kf, Object.assign({ fill: 'both', easing: ease }, o, { duration: t(o.duration), delay: t(o.delay || 0) })));
    };
    const p = (s) => id + '-' + s;
    q(p('overlay')).classList.add('is-live');

    an('select', [{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: 'linear' });
    an(p('overlay'), [{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: 'linear' });
    an(p('glow'), [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.6)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }], { duration: 700, delay: 200 });
    an(p('logo'), [{ opacity: 0, transform: 'scale(.86) translateY(8px)', filter: 'blur(6px)' }, { opacity: 1, transform: 'scale(1) translateY(0px)', filter: 'blur(0px)' }], { duration: 560, delay: 140, easing: 'cubic-bezier(.2,.8,.2,1)' });
    an(p('label'), [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'translateY(0px)' }], { duration: 300, delay: 460 });
    an(p('track'), [{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 500 });
    an(p('fill'), [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 620, delay: 500, easing: 'cubic-bezier(.4,0,.2,1)' });
    an(p('content'), [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.96)' }], { duration: 260, delay: 1140, easing: 'cubic-bezier(.5,0,.75,0)' });
    if (quedarse) an(p('glow'), [{ opacity: 1 }, { opacity: 0 }], { duration: 260, delay: 1140, easing: 'linear', fill: 'forwards' });
    else an(p('overlay'), [{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: 1200, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
    an('dashInner', [{ transform: 'scale(1.02)' }, { transform: 'scale(1)' }], { duration: 420, delay: 1160 });
    return anims;
  }

  /** Página de destino: el fondo que dejó la página anterior se desvanece sobre el contenido. */
  function llegada(root, id) {
    const el = elemento(root)(id + '-overlay');
    el.classList.add('is-live');
    el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: t(300), easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' })
      .finished.then((a) => { el.classList.remove('is-live'); a.cancel(); }, () => {});
  }

  App.ingreso = { html, animar, llegada, DURACION: t(1520), SALIDA: t(1400) };
})();
