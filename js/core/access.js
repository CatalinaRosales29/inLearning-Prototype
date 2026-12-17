/**
 * Control de acceso: sesión, alcance (instituciones y sedes) y permisos del perfil.
 *
 *   App.access.login(id) / logout()      sesión (localStorage)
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
  const KEY = 'inl.session.perfil';
  const A = () => App.data.accesos;
  const ORDEN = ['zegel', 'idat', 'ca', 'its'];

  const perfil = () => A().PERFILES.find((p) => p.id === App.storage.get(KEY)) || null;

  function login(id) {
    if (A().PERFILES.some((p) => p.id === id)) App.storage.set(KEY, id);
  }
  const logout = () => App.storage.remove(KEY);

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
  const can = (permiso) => !!perfil() && perfil().acciones.includes(permiso);

  /** Permiso que exige cada acción de escritura restringida. */
  const REQUIERE = { 'promo.new': 'promo.crear', 'promo.dup': 'promo.crear', 'perm.askDel': 'perm.eliminar', 'perm.confirmDel': 'perm.eliminar' };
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
    const abre = { auditoria: 'Configuración', intUpd: 'Interface' }; // el resto de enlaces son de módulos que todos los perfiles tienen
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
      if (e.key === KEY || e.key === null) window.location.reload();
    });
  }

  App.access = {
    inst: null, sedes: [], denegada: false,
    perfil, login, logout, sedesDe, instituciones, canInst, canTab, canItem, can, guard, middleware, abrir, vigilarSesion,
  };
})();
