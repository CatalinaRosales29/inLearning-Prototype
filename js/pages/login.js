/**
 * Login inLearning: validación del formulario, mostrar/ocultar contraseña y
 * redirección (simulada) al selector de institución.
 * En Angular: LoginComponent con un FormGroup (validators.required / email).
 */
(function () {
  'use strict';
  const App = window.App;
  App.fillIcons();

  const form = document.getElementById('login-form');
  const email = document.getElementById('il-email');
  const pass = document.getElementById('il-pass');
  const eye = document.getElementById('il-eye');
  const submit = document.getElementById('il-submit');
  const emailErr = document.getElementById('il-email-err');
  const passErr = document.getElementById('il-pass-err');

  const perfil = document.getElementById('il-perfil');
  const perfilInfo = document.getElementById('il-perfil-info');

  /* Perfiles de prueba: cada uno carga su usuario y muestra qué tiene asignado. */
  const PERFILES = App.data.accesos.PERFILES;
  perfil.innerHTML = PERFILES.map((p) => '<option value="' + p.id + '">' + App.esc(p.label) + '</option>').join('');
  function alcance(p) {
    if (p.alcance === '*') return 'Todas las instituciones y sedes';
    const names = App.data.instituciones.names;
    return Object.keys(p.alcance).map((i) => names[i] + ': ' + (p.alcance[i] === '*' ? 'todas las sedes' : p.alcance[i].join(', '))).join(' · ');
  }
  function elegirPerfil() {
    const p = PERFILES.find((x) => x.id === perfil.value) || PERFILES[0];
    email.value = p.email;
    perfilInfo.textContent = alcance(p);
  }
  perfil.value = PERFILES[0].id;
  elegirPerfil();

  const capa = document.getElementById('il-ingreso');
  capa.innerHTML = App.ingreso.html('inl');
  // Al volver con «Atrás» el navegador puede restaurar la página con la transición puesta.
  window.addEventListener('pageshow', (ev) => { if (ev.persisted) window.location.reload(); });

  // auth: mensaje de la última validación de la cuenta (correo no registrado, cuenta o rol inactivos…).
  const state = { show: false, loading: false, tried: false, auth: '' };

  function errors() {
    const e = email.value.trim();
    return {
      email: !e ? 'Ingresa tu correo electrónico.' : !/^\S+@\S+\.\S+$/.test(e) ? 'Ingresa un correo válido.' : state.auth,
      pass: !pass.value ? 'Ingresa tu contraseña.' : '',
    };
  }

  function paintField(input, errEl, msg) {
    errEl.textContent = msg;
    input.classList.toggle('is-error', !!msg);
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  }

  function render() {
    const er = state.tried ? errors() : { email: '', pass: '' };
    paintField(email, emailErr, er.email);
    paintField(pass, passErr, er.pass);

    const label = state.show ? 'Ocultar contraseña' : 'Mostrar contraseña';
    pass.type = state.show ? 'text' : 'password';
    eye.setAttribute('aria-label', label);
    eye.setAttribute('title', label);
    eye.setAttribute('aria-pressed', String(state.show));
    eye.innerHTML = App.icon(state.show ? 'eyeOff' : 'eye', 18);

    submit.disabled = state.loading;
    submit.innerHTML = state.loading ? '<span class="lg-spinner" aria-hidden="true"></span>Ingresando…' : 'Iniciar sesión';
  }

  perfil.addEventListener('change', () => {
    elegirPerfil();
    render();
  });
  // Cuenta institucional (SSO simulado): mismo ingreso que el formulario.
  const sso = document.getElementById('il-sso');
  if (sso) sso.addEventListener('click', () => form.requestSubmit());
  email.addEventListener('input', () => { state.auth = ''; render(); });
  pass.addEventListener('input', render);
  eye.addEventListener('click', () => {
    state.show = !state.show;
    render();
  });

  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (state.loading) return;
    state.tried = true;
    state.auth = '';
    const er = errors();
    if (er.email || er.pass) return render();
    // La cuenta debe existir en inlearning_usuarios, estar activa y tener un rol activo.
    const res = App.access.autenticar(email.value, pass.value);
    if (res.error) {
      state.auth = res.error;
      render();
      email.focus();
      return;
    }
    state.loading = true;
    render();
    App.ingreso.animar(capa, 'inl', true);
    App.access.login(res); // guarda inlearning_sesion (usuario y rolId) antes de salir
    // El fade-out del contenido termina en App.ingreso.SALIDA: en ese instante se cambia de página.
    // El fondo del documento toma el color de la transición por si el navegador muestra un cuadro intermedio.
    setTimeout(() => {
      document.documentElement.style.background = '#171717';
      window.location.replace('seleccion-institucion.html#ingreso');
    }, App.ingreso.SALIDA);
  });

  render();
})();
