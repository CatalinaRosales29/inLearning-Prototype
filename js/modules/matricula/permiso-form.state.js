/**
 * Formulario «Nuevo / editar permiso de matrícula»: estado, validaciones y guardado.
 * Lo comparten las 5 variantes visuales (ver permiso-form.views.js).
 * En Angular: PermisoFormService (estado del asistente) + validadores del FormGroup.
 *
 * store.wiz = {
 *   step, max, tried, open { sol, acad, perms, obs }, addSel, editId, q, err,
 *   d: { tipo, sol { code, name }, sede, division, programa, periodo, perms [], obs }
 * }
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const store = () => App.ctx.store;
  const P = () => App.data.permisos;
  const S = () => App.data.session;

  const PAGE_VARIANTS = ['pagina', 'asistentePagina'];
  const WIZARD_VARIANTS = ['asistente', 'asistentePagina'];

  const isPageMode = (s) => PAGE_VARIANTS.includes(s.formVariant);
  const isWizard = (s) => WIZARD_VARIANTS.includes(s.formVariant);

  /* --------------------------------------------------------------- */
  /* Mutaciones                                                        */
  /* --------------------------------------------------------------- */
  function open(p) {
    const s = store().get();
    const d = p
      ? { tipo: p.tipo, sol: { code: p.solCode, name: p.solName }, sede: p.sede, division: p.division, programa: p.programa, periodo: p.periodo, perms: p.permisos.map((x) => x.code), obs: p.obs }
      : { tipo: 'Alumno', sol: null, sede: '', division: '', programa: '', periodo: '', perms: [], obs: '' };
    const full = p || !isWizard(s);
    store().set({
      tab: 'Matrícula',
      mview: isPageMode(s) ? 'form' : 'list',
      wiz: { step: full ? 4 : 1, max: full ? 4 : 1, tried: false, open: { sol: true, acad: true, perms: true, obs: true }, addSel: '', editId: p ? p.id : null, d: d, q: '', err: '' },
    });
  }

  function updWiz(patch) {
    store().set((st) => ({ wiz: Object.assign({}, st.wiz, patch, { err: '' }) }));
  }

  function updD(patch) {
    store().set((st) => ({ wiz: Object.assign({}, st.wiz, { err: '', d: Object.assign({}, st.wiz.d, patch) }) }));
  }

  function wizErr(d, step) {
    if (step === 1 && !d.sol) return d.tipo === 'Alumno' ? 'Selecciona al alumno que recibirá el permiso.' : 'Selecciona la empresa que solicita el permiso.';
    if (step === 2 && (!d.sede || !d.division || !d.programa || !d.periodo)) return 'Completa sede, periodo, división y programa.';
    if (step === 3 && !d.perms.length) return 'Selecciona al menos un permiso.';
    return '';
  }

  function next() {
    const s = store().get();
    const w = s.wiz;
    if (w.step < 4) {
      const e = wizErr(w.d, w.step);
      if (e) return store().set({ wiz: Object.assign({}, w, { err: e }) });
      return store().set({ wiz: Object.assign({}, w, { step: w.step + 1, max: Math.max(w.max, w.step + 1), err: '' }) });
    }
    for (let i = 1; i <= 3; i++) {
      const e = wizErr(w.d, i);
      if (e) return store().set({ wiz: Object.assign({}, w, { step: i, err: e }) });
    }
    save();
  }

  function save() {
    const s = store().get();
    const w = s.wiz;
    const d = w.d;
    const user = S().auditUser;
    const hoy = S().hoy;
    const prev = w.editId ? s.permisos.find((p) => p.id === w.editId) : null;
    // Con «Ver» solo se consulta: guardar exige «Editar» (permiso existente) o «Crear» (nuevo).
    if (!App.access.can(prev ? 'perm.e' : 'perm.c')) return App.feedback.show('error', 'No tienes permiso para esta acción');
    const stamp = user + ' (' + hoy + ')';
    const permisos = d.perms.map((c) => (prev && prev.permisos.find((x) => x.code === c)) || { code: c, name: P().catName(c), user: user });
    const rec = Object.assign({}, prev || {}, {
      tipo: d.tipo, solCode: d.sol.code, solName: d.sol.name, sede: d.sede, division: d.division,
      programa: d.programa, periodo: d.periodo, obs: d.obs, permisos: permisos, actPor: stamp,
    });
    if (prev) {
      store().set({ permisos: s.permisos.map((p) => (p.id === prev.id ? rec : p)), mview: 'list', wiz: null });
      App.feedback.show('success', 'Permiso ' + prev.numero + ' actualizado');
    } else {
      const id = s.nextPermId;
      const numero = P().numeroOf(id);
      store().set({
        permisos: [Object.assign({}, rec, { id: id, numero: numero, fecha: hoy, creadoPor: stamp })].concat(s.permisos),
        nextPermId: id + 1, mview: 'list', wiz: null,
      });
      App.feedback.show('success', 'Permiso ' + numero + ' registrado');
    }
  }

  /** Variantes con secciones: valida todo y marca los errores (tried). */
  function secSave() {
    const w = store().get().wiz;
    const d = w.d;
    if (!d.sol || !d.division || !d.programa || !d.periodo || !d.sede || !d.perms.length) {
      return store().set({ wiz: Object.assign({}, w, { tried: true, open: { sol: true, acad: true, perms: true, obs: true } }) });
    }
    next();
  }

  /* --------------------------------------------------------------- */
  /* Valores derivados para las vistas                                */
  /* --------------------------------------------------------------- */
  function vm(s) {
    const w = s.wiz;
    const d = w.d;
    const data = P();
    const prev = w.editId ? s.permisos.find((p) => p.id === w.editId) : null;
    const isAl = d.tipo === 'Alumno';
    const src = isAl ? data.ALUMNOS : data.EMPRESAS;
    const wq = (w.q || '').trim().toLowerCase();
    const matches = src.filter((x) => !wq || (x.code + ' ' + x.name).toLowerCase().includes(wq)).slice(0, 8);
    const solObj = d.sol ? src.find((x) => x.code === d.sol.code) : null;
    const np = d.perms.length;
    const user = S().auditUser;
    const hoy = S().hoy;
    const fmt = App.format.dates;

    const meta = [
      ['Solicitante', 'Elige si el permiso se otorga a un alumno o a una empresa y búscalo.', d.sol ? d.sol.name : 'Alumno o empresa'],
      ['Datos académicos', 'Indica la sede, el periodo y el programa en que se registrará la matrícula.', d.programa ? d.programa + (d.periodo ? ' · ' + d.periodo : '') : 'Sede, periodo y programa'],
      ['Permisos', 'Marca los permisos que habilitan el registro de la matrícula.', np ? np + (np === 1 ? ' permiso seleccionado' : ' permisos seleccionados') : 'Permisos a otorgar'],
      ['Revisión', 'Verifica la información antes de grabar el registro.', 'Confirmar y grabar'],
    ];

    const issuesOf = (n) =>
      n === 1 ? (d.sol ? [] : [isAl ? 'Alumno' : 'Empresa'])
        : n === 2 ? [['Sede', d.sede], ['Periodo', d.periodo], ['División', d.division], ['Programa', d.programa]].filter((x) => !x[1]).map((x) => x[0])
          : n === 3 ? (np ? [] : ['Permisos']) : [];

    const steps = meta.map((m, i) => {
      const n = i + 1;
      const cur = n === w.step;
      const reach = n <= w.max;
      const issues = issuesOf(n);
      const isErr = n < 4 && ((cur && !!w.err) || (!cur && n < w.max && issues.length > 0));
      const done = !isErr && !cur && n < 4 && reach && !issues.length;
      return {
        n: n, title: m[0], cur: cur, reach: reach, done: done, isErr: isErr,
        st: isErr ? 'err' : done ? 'done' : cur ? 'cur' : 'pend',
        sub: isErr && issues.length ? 'Corregir: ' + issues.join(', ') : m[2],
        status: isErr ? (issues.length ? 'Corregir: ' + issues.join(', ') : 'Revisa este paso') : done ? 'Completado' : cur ? 'En curso' : 'Pendiente',
      };
    });

    /* Secciones (variantes pagina / drawer / modalUnico) */
    const feAll = {
      sol: d.sol ? '' : isAl ? 'Selecciona al alumno.' : 'Selecciona la empresa.',
      division: d.division ? '' : 'Elige una división.',
      programa: d.programa ? '' : 'Elige un programa.',
      periodo: d.periodo ? '' : 'Elige un periodo.',
      sede: d.sede ? '' : 'Elige una sede.',
      perms: np ? '' : 'Agrega al menos un permiso.',
    };
    const showFe = !!w.err || !!w.tried;
    const fe = {};
    Object.keys(feAll).forEach((k) => { fe[k] = showFe ? feAll[k] : ''; });
    const anyErr = Object.keys(fe).some((k) => fe[k]);
    const acadDone = !!(d.division && d.programa && d.periodo && d.sede);
    const doneMap = { sol: !!d.sol, acad: acadDone, perms: np > 0 };
    const curKey = ['sol', 'acad', 'perms'].find((k) => !doneMap[k]) || null;
    const mkSh = (k, done, status, sub, errKeys) => {
      const isOpen = !w.open || w.open[k] !== false;
      const err = errKeys.some((x) => fe[x]);
      const isDone = done && !err;
      const isCur = !isDone && !err && k === curKey;
      return {
        open: isOpen, sub: sub, status: status, err: err,
        badge: err ? 'err' : isDone ? 'done' : isCur ? 'cur' : 'pend',
        pill: err ? 'err' : done ? 'done' : 'pend',
      };
    };
    const sh = {
      sol: mkSh('sol', !!d.sol, d.sol ? 'Completo' : 'Pendiente', meta[0][2], ['sol']),
      acad: mkSh('acad', acadDone, acadDone ? 'Completo' : 'Pendiente', meta[1][2], ['division', 'programa', 'periodo', 'sede']),
      perms: mkSh('perms', np > 0, np ? np + (np === 1 ? ' agregado' : ' agregados') : 'Pendiente', meta[2][2], ['perms']),
      obs: mkSh('obs', !!d.obs, d.obs ? 'Con observación' : 'Opcional', d.obs ? d.obs.slice(0, 70) : 'Sin observación', []),
    };

    const solList = solObj && !matches.some((x) => x.code === solObj.code) ? [solObj].concat(matches) : matches;
    const permUser = (c) => {
      const old = prev && prev.permisos.find((x) => x.code === c);
      return old ? old.user : user;
    };

    return {
      w: w, d: d, prev: prev, isAl: isAl, np: np, meta: meta, steps: steps, fe: fe, sh: sh,
      locked: !d.sol, progDis: !d.sol || !d.division,
      hasSecErr: !!w.tried && anyErr,
      title: prev ? 'Permiso ' + prev.numero : 'Nuevo permiso de matrícula',
      crumb: prev ? prev.numero : 'Nuevo permiso',
      numero: prev ? prev.numero : 'Por asignar',
      fecha: fmt(prev ? prev.fecha : hoy),
      user: prev ? prev.creadoPor.split(' (')[0] : user,
      saveLabel: prev ? 'Guardar cambios' : 'Grabar permiso',
      primaryLabel: w.step < 4 ? 'Siguiente' : prev ? 'Guardar cambios' : 'Grabar permiso',
      tipoOpts: [['Alumno', 'Permiso individual para un estudiante.'], ['Empresa', 'Permiso para colaboradores de una empresa con convenio.']]
        .map(([t, desc]) => ({ label: t, desc: desc, on: d.tipo === t })),
      solLabel: d.sol ? (isAl ? 'Alumno seleccionado' : 'Empresa seleccionada') : isAl ? 'Buscar alumno' : 'Buscar empresa',
      solPh: isAl ? 'Buscar alumno por nombre o código' : 'Buscar empresa por nombre o RUC',
      solSearchLabel: isAl ? 'Buscar alumno' : 'Buscar empresa',
      solPickTitle: isAl ? 'Selecciona un alumno' : 'Selecciona una empresa',
      solPickStatus: d.sol ? '1 seleccionado' : matches.length === 1 ? '1 coincidencia' : matches.length + ' coincidencias',
      solResults: solList.map((x) => ({
        code: x.code, name: x.name, initials: App.format.initials(x.name, isAl),
        sub: isAl ? 'Cód. ' + x.code + ' · ' + x.programa + ' · ' + x.sede : 'RUC ' + x.code + ' · ' + x.sub,
        codeLabel: (isAl ? 'Cód. ' : 'RUC ') + x.code, info: isAl ? x.programa + ' · ' + x.sede : x.sub,
        sel: !!d.sol && d.sol.code === x.code,
      })),
      noResults: !matches.length,
      wq: w.q || '',
      solInitials: d.sol ? App.format.initials(d.sol.name, isAl) : '',
      solCodeLabel: d.sol ? (isAl ? 'Código de alumno: ' : 'RUC: ') + d.sol.code : '',
      solExtra: solObj ? (isAl ? solObj.division + ' · ' + solObj.programa : solObj.sub) : '',
      showPrefill: isAl && !!d.sol,
      programas: data.DIVISIONES[d.division] || [],
      progPh: d.division ? 'Selecciona un programa' : 'Primero elige una división',
      catCards: data.CATALOGO.map((c) => Object.assign({}, c, { sel: d.perms.includes(c.code) })),
      permSelLabel: np + ' de ' + data.CATALOGO.length + ' seleccionados',
      availPerms: data.CATALOGO.filter((c) => !d.perms.includes(c.code)).map((c) => ({ value: c.code, label: c.code + ' · ' + c.name })),
      addedPerms: d.perms.map((c) => ({ code: c, name: data.catName(c), user: permUser(c) })),
      reviewSol: [
        { label: 'Tipo', value: d.tipo },
        { label: isAl ? 'Código de alumno' : 'RUC', value: d.sol ? d.sol.code : '—' },
        { label: isAl ? 'Apellidos y nombres' : 'Razón social', value: d.sol ? d.sol.name : '—' },
      ],
      reviewAcad: [
        { label: 'Sede', value: d.sede || '—' }, { label: 'Periodo', value: d.periodo || '—' },
        { label: 'División', value: d.division || '—' }, { label: 'Programa', value: d.programa || '—' },
      ],
      reviewObs: d.obs || 'Sin observaciones.',
      auditCreado: fmt(prev ? prev.creadoPor : stampOf(user, hoy)),
      auditAct: fmt(prev ? prev.actPor : stampOf(user, hoy)),
      sfSummary: d.sol ? d.sol.name + ' · ' + np + (np === 1 ? ' permiso' : ' permisos') : 'Aún no seleccionas al solicitante',
      sumSol: d.sol ? d.sol.name : 'Sin seleccionar',
      sumSolSub: d.sol ? d.tipo + ' · ' + d.sol.code : 'Elige alumno o empresa',
      sumProg: d.programa ? d.programa + ' · ' + (d.periodo || 'sin periodo') : 'Sin definir',
    };
  }

  function stampOf(user, fecha) {
    return user + ' (' + fecha + ')';
  }

  /* --------------------------------------------------------------- */
  /* Acciones                                                          */
  /* --------------------------------------------------------------- */
  App.actions.register({
    'permForm.new': () => open(null),
    'permForm.open': (ctx) => {
      const p = store().get().permisos.find((x) => x.id === Number(ctx.data.id));
      if (p) open(p);
    },
    'permForm.cancel': () => store().set({ mview: 'list', wiz: null }),
    'permForm.goList': () => store().set({ tab: 'Matrícula', matItem: 'perm', mview: 'list', wiz: null }),
    'permForm.step': (ctx) => {
      const n = Number(ctx.arg);
      if (n <= store().get().wiz.max) updWiz({ step: n });
    },
    'permForm.back': () => updWiz({ step: store().get().wiz.step - 1 }),
    'permForm.next': next,
    'permForm.secSave': secSave,
    'permForm.tipo': (ctx) => {
      const w = store().get().wiz;
      if (w.d.tipo === ctx.arg) return;
      store().set({ wiz: Object.assign({}, w, { q: '', err: '', d: Object.assign({}, w.d, { tipo: ctx.arg, sol: null }) }) });
    },
    'permForm.q': (ctx) => updWiz({ q: ctx.value }),
    'permForm.pick': (ctx) => {
      const d = store().get().wiz.d;
      const isAl = d.tipo === 'Alumno';
      const x = (isAl ? P().ALUMNOS : P().EMPRESAS).find((r) => r.code === ctx.data.code);
      if (!x) return;
      updD(isAl ? { sol: { code: x.code, name: x.name }, sede: x.sede, division: x.division, programa: x.programa } : { sol: { code: x.code, name: x.name } });
    },
    'permForm.clearSol': () => updD({ sol: null }),
    'permForm.field': (ctx) => updD({ [ctx.arg]: ctx.value }),
    'permForm.division': (ctx) => updD({ division: ctx.value, programa: '' }),
    'permForm.togglePerm': (ctx) => {
      const c = ctx.arg;
      store().set((st) => {
        const ps = st.wiz.d.perms;
        return { wiz: Object.assign({}, st.wiz, { err: '', d: Object.assign({}, st.wiz.d, { perms: ps.includes(c) ? ps.filter((x) => x !== c) : ps.concat(c) }) }) };
      });
    },
    'permForm.addSel': (ctx) => updWiz({ addSel: ctx.value }),
    'permForm.add': () => {
      const c = store().get().wiz.addSel;
      if (!c) return;
      store().set((st) => ({
        wiz: Object.assign({}, st.wiz, { addSel: '', err: '', d: Object.assign({}, st.wiz.d, { perms: st.wiz.d.perms.includes(c) ? st.wiz.d.perms : st.wiz.d.perms.concat(c) }) }),
      }));
    },
    'permForm.remove': (ctx) => {
      const c = ctx.arg;
      store().set((st) => ({ wiz: Object.assign({}, st.wiz, { d: Object.assign({}, st.wiz.d, { perms: st.wiz.d.perms.filter((x) => x !== c) }) }) }));
    },
    'permForm.toggleSection': (ctx) => {
      const k = ctx.arg;
      store().set((st) => {
        const isOpen = !st.wiz.open || st.wiz.open[k] !== false;
        return { wiz: Object.assign({}, st.wiz, { open: Object.assign({}, st.wiz.open, { [k]: !isOpen }) }) };
      });
    },
  });

  App.permisoForm = Object.assign(App.permisoForm || {}, { open: open, vm: vm, isPageMode: isPageMode, isWizard: isWizard });
})();
