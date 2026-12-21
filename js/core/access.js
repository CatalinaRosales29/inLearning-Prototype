/**
 * Control de acceso: sesión, alcance (instituciones y sedes) y permisos del perfil.
 *
 *   App.access.autenticar(correo, clave) valida la cuenta contra inlearning_usuarios / inlearning_roles
 *   App.access.login(res) / logout()     sesión (inlearning_sesion, ver js/core/db.js)
 *   App.access.perfil()                  perfil efectivo: usuario de la sesión + permisos de su rol
 *   App.access.instituciones()           instituciones autorizadas
 *   App.access.sedesDe(inst)             sedes autorizadas de una institución
 *   App.access.abrir(instPedida)         resuelve la institución de la URL y recorta los datos
 *   App.access.canTab / canItem / can    módulos, opciones de menú y acciones
 *   App.access.guard(accion)             lo consulta App.actions antes de ejecutar cualquier acción
 *
 * En Angular: AuthService + CanActivate (rutas) + directiva *appCan.
 * Es una simulación en el navegador: en producción el backend debe validar y filtrar cada petición.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const A = () => App.data.accesos;
  const K = () => App.db.KEYS;
  const ORDEN = ['zegel', 'idat', 'ca', 'its'];

  /** 'Andrea Arcela' -> 'ARCELA ANDREA' (usuario como figura en los registros). */
  function auditDe(nombre) {
    const w = nombre.trim().split(/\s+/);
    return (w.length > 1 ? w.slice(-1).concat(w.slice(0, -1)) : w).join(' ').toUpperCase();
  }

  /**
   * Traduce los permisos del rol (submódulo × Ver/Crear/Editar/Eliminar) al perfil que consume el sistema:
   *   alcance      instituciones del usuario que también están en el alcance del rol (y sus sedes, si las tiene limitadas)
   *   modulos      pestañas con al menos un submódulo con «Ver»
   *   sinOpciones  opciones del menú Matrícula sin «Ver» (Matrícula Batch tampoco para quien opera por sede)
   *   acciones     permisos de escritura usados por las pantallas (crear promoción, eliminar permiso)
   *   permisos     letras por submódulo, para App.access.can('submódulo.letra')
   */
  function perfilDe(u, r) {
    const p = r.permisos || {};
    const has = (id, l) => (p[id] || '').includes(l);
    const subs = {};
    App.data.roles.SECCIONES.forEach(([nombre, mods]) => { subs[nombre] = mods.map((m) => m[0]); });
    const ver = (ids) => (ids || []).some((id) => has(id, 'v'));

    const alcance = {};
    ORDEN.filter((i) => (u.apps || []).includes(i) && (r.insts || []).includes(i))
      .forEach((i) => { alcance[i] = u.sedes && u.sedes[i] ? u.sedes[i].slice() : '*'; });
    const porSede = Object.keys(alcance).some((i) => alcance[i] !== '*');

    const modulos = ['Dashboard'];
    if (ver(subs['Programación'])) modulos.push('Programación');
    if (ver(subs['Matrícula'])) modulos.push('Matrícula');
    if (has('int', 'v') && !porSede) modulos.push('Interface'); // proceso de toda la institución
    if (has('desc', 'v')) modulos.push('Descuentos');
    if (ver(subs['Configuración'])) modulos.push('Configuración');

    const sinOpciones = subs['Matrícula'].filter((id) => !has(id, 'v'));
    if (porSede) sinOpciones.push('batch');
    const acciones = [];
    if (has('promos', 'c')) acciones.push('promo.crear');
    if (has('perm', 'd')) acciones.push('perm.eliminar');

    return {
      id: 'u' + u.id, userId: u.id, rolId: r.id, label: r.nombre, nombre: u.nombre, email: u.correo, audit: auditDe(u.nombre),
      alcance: alcance, modulos: modulos, sinOpciones: sinOpciones, acciones: acciones, permisos: p,
    };
  }

  /** Perfil de la sesión. Se recalcula solo si cambian la sesión, los roles o los usuarios guardados. */
  let cache = { firma: null, perfil: null };
  function perfil() {
    const firma = [K().sesion, K().roles, K().usuarios].map((k) => App.storage.get(k)).join('\u0001');
    if (firma !== cache.firma) cache = { firma: firma, perfil: construir() };
    return cache.perfil;
  }
  function construir() {
    const ses = App.db.sesion();
    if (!ses) return null;
    const roles = App.db.roles();
    const u = App.db.usuarios(roles).find((x) => x.id === ses.userId);
    const r = u && roles.find((x) => x.id === u.rolId);
    // Una cuenta desactivada, o con su rol desactivado, pierde el acceso aunque tenga sesión abierta.
    if (!u || u.estado !== 'Activo' || !r || r.estado !== 'Activo') return null;
    return perfilDe(u, r);
  }

  /** Valida el ingreso: devuelve { user, rol } o { error } con un mensaje para el formulario. */
  function autenticar(correo, clave) {
    const c = String(correo || '').trim().toLowerCase();
    const roles = App.db.roles();
    const u = App.db.usuarios(roles).find((x) => x.correo.toLowerCase() === c);
    if (!u) return { error: 'No existe una cuenta registrada con este correo.' };
    if (u.estado !== 'Activo') return { error: 'Esta cuenta está inactiva. Comunícate con el administrador.' };
    if (u.password && u.password !== clave) return { error: 'La contraseña no es correcta.' };
    const r = roles.find((x) => x.id === u.rolId);
    if (!r) return { error: 'Esta cuenta no tiene un rol asignado.' };
    if (r.estado !== 'Activo') return { error: 'El rol de esta cuenta (' + r.nombre + ') está desactivado.' };
    if (!Object.keys(perfilDe(u, r).alcance).length) return { error: 'Esta cuenta no tiene instituciones habilitadas para su rol.' };
    return { user: u, rol: r };
  }

  const login = (res) => { if (res && res.user && res.rol) App.db.iniciarSesion(res.user, res.rol); };
  const logout = () => App.db.cerrarSesion();

  function sedesDe(inst) {
    const p = perfil();
    const all = (A().SEDES[inst] || []).map((s) => s[1]);
    if (!p) return [];
    const a = p.alcance === '*' ? '*' : p.alcance[inst];
    return a === '*' ? all : all.filter((n) => (a || []).includes(n));
  }
  const instituciones = () => ORDEN.filter((i) => sedesDe(i).length);
  const canInst = (inst) => instituciones().includes(inst);

  const canTab = (tab) => !!perfil() && perfil().modulos.includes(tab);
  const canItem = (id) => !!perfil() && !perfil().sinOpciones.includes(id);
  /** can('promo.crear') (acción de pantalla) o can('usuarios.c') (submódulo + letra v/c/e/d del rol). */
  function can(permiso) {
    const p = perfil();
    if (!p) return false;
    if (p.acciones.includes(permiso)) return true;
    const m = /^(\w+)\.([vced])$/.exec(permiso);
    return !!m && (p.permisos[m[1]] || '').includes(m[2]);
  }

  /** Permiso que exige cada acción de escritura restringida. */
  const REQUIERE = {
    'promo.new': 'promo.crear', 'promo.dup': 'promo.crear', 'perm.askDel': 'perm.eliminar', 'perm.confirmDel': 'perm.eliminar',
    // Configuración › Usuarios y Roles
    'usr.new': 'usuarios.c', 'usr.edit': 'usuarios.e', 'usr.askReset': 'usuarios.e', 'usr.reset': 'usuarios.e', 'usr.askDel': 'usuarios.d', 'usr.del': 'usuarios.d',
    'rol.new': 'roles.c', 'rol.edit': 'roles.e', 'rol.askEstado': 'roles.e', 'rol.estado': 'roles.e',
  };
  const avisar = (text) => App.feedback.show('error', text);

  function guard(accion) {
    const req = REQUIERE[accion];
    if ((!req || can(req)) && (!/^cfg\./.test(accion) || canTab('Configuración'))) return true;
    avisar('No tienes permiso para esta acción');
    return false;
  }

  /** Regla del store: revierte cualquier cambio de estado hacia un módulo, opción o sede sin permiso. */
  function middleware(prev, next) {
    const patch = {};
    if (!canTab(next.tab) || (next.tab === 'Matrícula' && !canItem(next.matItem))) {
      const ok = canTab(prev.tab) && canItem(prev.matItem);
      Object.assign(patch, ok ? { tab: prev.tab, matItem: prev.matItem, view: prev.view } : { tab: 'Dashboard', matItem: 'perm' });
      setTimeout(() => avisar('No tienes acceso a este módulo'), 0);
    }
    if (next.dashSede !== 'Todas' && !App.access.sedes.includes(next.dashSede)) patch.dashSede = prev.dashSede;
    return Object.keys(patch).length ? patch : null;
  }

  /* ---------------------------------------------------------------- */
  /* Recorte de los datos: lo no autorizado no llega a las pantallas    */
  /* ---------------------------------------------------------------- */
  /** Reemplaza el contenido de un arreglo conservando su referencia. */
  const replace = (arr, items) => arr.splice(0, arr.length, ...items);

  /** Los mocks están escritos con las sedes de Zegel: se trasladan a las de la institución abierta. */
  function traductor(inst) {
    const z = A().SEDES.zegel;
    const own = A().SEDES[inst];
    const idx = (k, v) => z.findIndex((s) => s[k] === v);
    return {
      nombre: (n) => { const i = idx(1, n); return i < 0 ? n : own[i % own.length][1]; },
      codigo: (c) => { const i = idx(0, c); return i < 0 ? c : own[i % own.length][0]; },
    };
  }

  function hash(t) {
    let h = 7;
    for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 1000003;
    return h;
  }

  function recortar(inst, sedes) {
    const d = App.data;
    const tr = traductor(inst);
    const ok = (n) => sedes.includes(n);
    const mover = (x) => Object.assign({}, x, { sede: tr.nombre(x.sede) });

    // Programación
    const prog = d.programacion;
    replace(prog.SEDES, A().SEDES[inst].filter((s) => ok(s[1])).map((s) => ({ code: s[0], name: s[1] })));
    const vistos = {};
    replace(prog.PROMOCIONES, prog.PROMOCIONES.map(mover).filter((p) => {
      if (!ok(p.sede)) return false;
      const c = prog.codeOf(p);
      if (vistos[c]) return false;
      vistos[c] = true;
      return true;
    }));

    // Registro de permisos
    const per = d.permisos;
    replace(per.SEDES_M, sedes);
    replace(per.ALUMNOS, per.ALUMNOS.map(mover).filter((a) => ok(a.sede)));
    replace(per.PERMISOS, per.PERMISOS.map(mover).filter((p) => ok(p.sede)));

    // Pre-matrícula / alumnos nuevos
    const pi = d.preInscripcion;
    replace(pi.ALUMNOS, pi.ALUMNOS.map(mover).filter((a) => ok(a.sede)));
    Object.keys(pi.PROMOCIONES).forEach((k) => {
      replace(pi.PROMOCIONES[k], pi.PROMOCIONES[k].map((p) => {
        const s = tr.nombre(p.sede);
        return Object.assign({}, p, { label: p.label.replace('(' + p.sede + ')', '(' + s + ')'), sede: s });
      }).filter((p) => ok(p.sede)));
    });

    // Distribución entre grupos
    const dis = d.distribucion;
    replace(dis.PROMOCIONES, dis.PROMOCIONES.map(mover).filter((p) => ok(p.sede)));

    // Cambio de horario
    const hor = d.cambioHorario;
    replace(hor.ALUMNOS, hor.ALUMNOS.map(mover).filter((a) => ok(a.sede)));

    // Retiros por aula
    const ret = d.retirosAula;
    replace(ret.AULAS, ret.AULAS.map(mover).filter((a) => ok(a.sede)));

    // Carga hábil: cada alumno pertenece a una sede, en proporción a su tamaño
    const ch = d.cargaHabil;
    const base = ch.porDivision;
    const tabla = A().SEDES[inst];
    const total = tabla.reduce((a, s) => a + s[2], 0);
    const sedeDe = (id) => {
      let r = hash(id + inst) * 7919 % total;
      return (tabla.find((s) => (r -= s[2]) < 0) || tabla[0])[1];
    };
    const cache = {};
    ch.porDivision = (div) => {
      if (cache[div]) return cache[div];
      const D = base(div);
      const stu = D.stu.filter((x) => ok(sedeDe(x.id)));
      const byId = {};
      stu.forEach((x) => { byId[x.id] = x; });
      const prods = D.prods.map((p) => [p[0], p[1], stu.filter((x) => x.prod === p[0]).length, p[3]]);
      cache[div] = { div: div, prods: prods, stu: stu, byId: byId };
      return cache[div];
    };

    // Notificaciones
    const abre = { auditoria: 'Configuración', usuarios: 'Configuración', intUpd: 'Interface' }; // el resto de enlaces son de módulos que todos los perfiles tienen
    replace(d.notificaciones, d.notificaciones
      .filter((n) => (!n.sede || ok(tr.nombre(n.sede))) && (!abre[n.ir] || canTab(abre[n.ir])))
      .map((n) => (n.sede ? Object.assign({}, n, { desc: n.desc.replace('-' + n.cod + '-', '-' + tr.codigo(n.cod) + '-') }) : n)));

    // Menú de Matrícula
    replace(d.matItems, d.matItems.filter((i) => canItem(i[0])));
  }

  /**
   * Abre el sistema en la institución pedida por la URL. Si no está autorizada, abre la primera
   * que sí lo está y lo deja indicado en `denegada`. Devuelve false si no hay sesión.
   */
  function abrir(pedida) {
    const p = perfil();
    const list = instituciones();
    if (!p || !list.length) return false;
    const inst = canInst(pedida) ? pedida : list[0];
    App.access.inst = inst;
    App.access.sedes = sedesDe(inst);
    App.access.denegada = !!pedida && pedida !== inst;
    if (App.access.denegada) {
      // La URL deja de mostrar la institución no autorizada (algunos navegadores no lo permiten con file://).
      try { window.history.replaceState(null, '', '?inst=' + inst); } catch (e) { /* se ignora */ }
    }
    Object.assign(App.data.session, { user: { name: p.nombre, role: p.label, photo: null }, auditUser: p.audit });
    recortar(inst, App.access.sedes);
    return true;
  }

  /** Si la sesión cambia en otra pestaña, se recarga para no mezclar perfiles. */
  function vigilarSesion() {
    window.addEventListener('storage', (e) => {
      if (e.key === K().sesion || e.key === null) window.location.reload();
    });
  }

  App.access = {
    inst: null, sedes: [], denegada: false,
    perfil, autenticar, login, logout, sedesDe, instituciones, canInst, canTab, canItem, can, guard, middleware, abrir, vigilarSesion,
  };
})();
