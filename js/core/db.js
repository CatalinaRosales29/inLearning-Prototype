/**
 * Almacenamiento compartido del prototipo (localStorage): única fuente de Roles, Usuarios y Sesión.
 *
 *   inlearning_roles     [{ id, nombre, descripcion, sistema, estado, instituciones,
 *                           permisos: { Módulo: { submódulo: { ver, crear, editar, eliminar } } } }]
 *   inlearning_usuarios  [{ id, nombre, correo, password, rolId, instituciones, sedes, estado, activo }]
 *   inlearning_sesion    { userId, rolId, nombre, correo, rol, inicio }
 *
 * La primera vez se siembran con los mocks (roles.mock.js y usuarios.mock.js). Después, todas las
 * pantallas leen y escriben aquí, y App.data.roles.ROLES / App.data.usuarios.USUARIOS se reemplazan
 * por lo guardado para que el resto del código trabaje siempre con los datos persistidos.
 *
 * En memoria los roles guardan sus permisos como letras por submódulo ({ promos: 'vce' }); la
 * conversión al mapa { ver, crear, editar, eliminar } ocurre solo al leer y escribir.
 *
 * La cuenta principal (ADMIN_CORREO, Administrador general) está protegida: en cada carga (login y
 * sistema) y en cada guardado se reactiva si estaba inactiva, y no puede desactivarse ni eliminarse.
 * En Angular / backend: RolesService, UsuariosService y AuthService sobre una API REST.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const KEYS = { roles: 'inlearning_roles', usuarios: 'inlearning_usuarios', sesion: 'inlearning_sesion' };
  const ACCIONES = [['v', 'ver'], ['c', 'crear'], ['e', 'editar'], ['d', 'eliminar']];
  const ADMIN_CORREO = 'admin@inlearning.edu.pe';
  const esAdmin = (u) => !!u && String(u.correo || '').toLowerCase() === ADMIN_CORREO;

  const leer = (k) => {
    try { const v = App.storage.get(k); return v ? JSON.parse(v) : null; } catch (e) { return null; }
  };
  const escribir = (k, v) => App.storage.set(k, JSON.stringify(v));
  const R = () => App.data.roles;

  /* ---------- Roles: memoria ⇄ almacenamiento ---------- */
  function rolAGuardado(r) {
    const permisos = {};
    R().SECCIONES.forEach(([modulo, subs]) => {
      permisos[modulo] = {};
      subs.forEach(([id]) => {
        const p = (r.permisos && r.permisos[id]) || '';
        permisos[modulo][id] = ACCIONES.reduce((o, [l, nombre]) => Object.assign(o, { [nombre]: p.includes(l) }), {});
      });
    });
    return {
      id: r.id, nombre: r.nombre, descripcion: r.desc || '', sistema: !!r.sistema, estado: r.estado || 'Activo',
      instituciones: (r.insts || []).slice(), permisos: permisos,
    };
  }
  function rolDeGuardado(g) {
    const permisos = {};
    Object.keys(g.permisos || {}).forEach((modulo) => {
      Object.keys(g.permisos[modulo] || {}).forEach((id) => {
        const a = g.permisos[modulo][id] || {};
        const letras = ACCIONES.filter(([, nombre]) => a[nombre]).map(([l]) => l).join('');
        if (letras) permisos[id] = letras;
      });
    });
    return {
      id: g.id, nombre: g.nombre, desc: g.descripcion || '', sistema: !!g.sistema, estado: g.estado || 'Activo',
      insts: (g.instituciones || []).slice(), permisos: permisos,
    };
  }

  /* ---------- Usuarios: memoria ⇄ almacenamiento ---------- */
  function usuarioAGuardado(u, roles) {
    // El nombre del rol elegido en el formulario manda; el id se conserva si el rol ya no existe.
    const r = roles.find((x) => x.nombre === u.rol) || roles.find((x) => x.id === u.rolId);
    return {
      id: u.id, nombre: u.nombre, correo: u.correo, password: u.password || '', rolId: r ? r.id : u.rolId || null,
      instituciones: (u.apps || []).slice(), sedes: u.sedes || null, estado: u.estado, activo: u.estado === 'Activo',
    };
  }
  function usuarioDeGuardado(g, roles) {
    const r = roles.find((x) => x.id === g.rolId);
    return {
      id: g.id, nombre: g.nombre, correo: g.correo, password: g.password || '', rolId: g.rolId, rol: r ? r.nombre : '',
      apps: (g.instituciones || []).slice(), sedes: g.sedes || null, estado: g.estado || (g.activo === false ? 'Inactivo' : 'Activo'),
    };
  }

  /* ---------- Siembra inicial (solo si aún no existen) ---------- */
  function sembrar() {
    if (!App.data || !App.data.roles || !App.data.usuarios) return;
    if (!Array.isArray(leer(KEYS.roles))) escribir(KEYS.roles, R().ROLES.map(rolAGuardado));
    if (!Array.isArray(leer(KEYS.usuarios))) {
      const roles = R().ROLES;
      const perfiles = (App.data.accesos && App.data.accesos.PERFILES) || [];
      const lista = App.data.usuarios.USUARIOS.map((u) => {
        // Los perfiles de la demo limitados a ciertas sedes conservan ese alcance.
        const p = perfiles.find((x) => x.email === u.correo);
        const sedes = {};
        if (p && p.alcance !== '*') Object.keys(p.alcance).forEach((i) => { if (p.alcance[i] !== '*') sedes[i] = p.alcance[i].slice(); });
        return Object.assign({}, u, { sedes: Object.keys(sedes).length ? sedes : null });
      });
      // El administrador de la demo siempre existe.
      if (!lista.some((u) => u.correo === 'admin@inlearning.edu.pe')) {
        lista.unshift({ id: lista.reduce((m, u) => Math.max(m, u.id), 0) + 1, nombre: 'Andrea Arcela', correo: 'admin@inlearning.edu.pe', rol: 'Administrador general', apps: ['idat', 'zegel', 'ca', 'its'], estado: 'Activo' });
      }
      escribir(KEYS.usuarios, lista.map((u) => usuarioAGuardado(u, roles)));
    }
  }

  /**
   * Cuenta principal siempre activa: si en inlearning_usuarios quedó inactiva (o fue borrada), se
   * restaura con su rol de Administrador general, y ese rol también se reactiva.
   */
  function protegerAdmin() {
    const gRoles = leer(KEYS.roles);
    const gUsuarios = leer(KEYS.usuarios);
    if (!Array.isArray(gRoles) || !Array.isArray(gUsuarios)) return;
    const rolAdmin = gRoles.find((r) => r.nombre === 'Administrador general') || gRoles.find((r) => r.sistema);
    let u = gUsuarios.find(esAdmin);
    let cambio = false;
    if (!u) {
      u = { id: gUsuarios.reduce((m, x) => Math.max(m, x.id), 0) + 1, nombre: 'Andrea Arcela', correo: ADMIN_CORREO, password: '',
        rolId: rolAdmin ? rolAdmin.id : null, instituciones: ['zegel', 'idat', 'ca', 'its'], sedes: null, estado: 'Activo', activo: true };
      gUsuarios.unshift(u);
      cambio = true;
    }
    if (u.estado !== 'Activo' || u.activo !== true) { u.estado = 'Activo'; u.activo = true; cambio = true; }
    if (rolAdmin && !gRoles.some((r) => r.id === u.rolId)) { u.rolId = rolAdmin.id; cambio = true; }
    if (!Array.isArray(u.instituciones) || !u.instituciones.length) { u.instituciones = ['zegel', 'idat', 'ca', 'its']; cambio = true; }
    if (cambio) escribir(KEYS.usuarios, gUsuarios);
    const r = gRoles.find((x) => x.id === u.rolId);
    if (r && r.estado !== 'Activo') { r.estado = 'Activo'; escribir(KEYS.roles, gRoles); }
  }

  /* ---------- API ---------- */
  const roles = () => (leer(KEYS.roles) || []).map(rolDeGuardado);
  const usuarios = (rs) => {
    const lista = rs || roles();
    return (leer(KEYS.usuarios) || []).map((g) => usuarioDeGuardado(g, lista));
  };
  const guardarRoles = (lista) => escribir(KEYS.roles, lista.map(rolAGuardado));
  // La cuenta principal nunca se guarda inactiva.
  const guardarUsuarios = (lista, rs) => escribir(KEYS.usuarios, lista.map((u) => usuarioAGuardado(esAdmin(u) ? Object.assign({}, u, { estado: 'Activo' }) : u, rs || roles())));

  const sesion = () => leer(KEYS.sesion);
  function iniciarSesion(u, r) {
    escribir(KEYS.sesion, { userId: u.id, rolId: r.id, nombre: u.nombre, correo: u.correo, rol: r.nombre, inicio: new Date().toISOString() });
  }
  const cerrarSesion = () => App.storage.remove(KEYS.sesion);
  const siguienteId = (lista) => lista.reduce((m, x) => Math.max(m, x.id), 0) + 1;

  sembrar();
  protegerAdmin();
  // El resto del código lee estos arreglos: pasan a ser los datos guardados.
  if (App.data && App.data.roles) {
    App.data.roles.ROLES = roles();
    if (App.data.usuarios) {
      App.data.usuarios.USUARIOS = usuarios(App.data.roles.ROLES);
      App.data.usuarios.ROLES = App.data.roles.ROLES.map((r) => r.nombre);
    }
  }
  App.storage.remove('inl.session.perfil'); // sesión del esquema anterior (por perfil de demo)

  App.db = { KEYS, ADMIN_CORREO, esAdmin, roles, usuarios, guardarRoles, guardarUsuarios, sesion, iniciarSesion, cerrarSesion, siguienteId };
})();
