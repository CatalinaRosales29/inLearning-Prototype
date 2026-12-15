/**
 * Modal «Nueva / Editar promoción» con validación (secciones, capacidad y código duplicado).
 * En Angular: PromocionFormComponent (diálogo) con un FormGroup y validadores.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const esc = App.esc;
  const store = () => App.ctx.store;
  const P = () => App.data.programacion;

  const NEW_FORM = { producto: 'DSI', periodo: '2027-I', ciclo: 'I', sede: 'Lima Centro', curr: 'Currículo 2025 v2', secciones: 3, cap: 120, mat: 0, estado: 'Borrador' };

  function open(p) {
    store().set({ modal: p ? 'edit' : 'new', editId: p ? p.id : null, formError: '', form: Object.assign({}, p || Object.assign({}, NEW_FORM, { sede: P().SEDES[0].name })) });
  }

  function save() {
    const D = P();
    const s = store().get();
    const form = s.form;
    const secciones = parseInt(form.secciones, 10);
    const cap = parseInt(form.cap, 10);
    if (!secciones || secciones < 1) return store().set({ formError: 'Ingresa al menos una sección.' });
    if (!cap || cap < 1) return store().set({ formError: 'Ingresa una capacidad válida.' });
    const code = D.codeOf(form);
    if (s.promos.some((p) => p.id !== s.editId && D.codeOf(p) === code)) return store().set({ formError: 'Ya existe la promoción ' + code + '.' });
    const clean = Object.assign({}, form, { secciones: secciones, cap: cap, mat: Math.min(form.mat || 0, cap) });
    if (s.modal === 'edit') {
      store().set({ promos: s.promos.map((p) => (p.id === s.editId ? Object.assign({}, clean, { id: s.editId }) : p)), modal: null });
      App.feedback.show('success', 'Promoción actualizada', 'Los cambios de la promoción ' + code + ' se guardaron correctamente.');
    } else {
      const id = s.nextId;
      store().set({ promos: [Object.assign({}, clean, { id: id })].concat(s.promos), nextId: id + 1, modal: null });
      App.feedback.show('success', 'Promoción creada', 'La promoción ' + code + ' se registró correctamente.');
    }
  }

  function sel(label, key, form, options, full) {
    return (
      '<label class="' + App.cx('field field--tight', full && 'field--full') + '">' + esc(label) +
      App.PSelect.render({ id: 'pm-' + key, value: form[key], options: options, height: 42, onChange: 'promoForm.field:' + key }) +
      '</label>'
    );
  }

  function num(label, key, form, attrs) {
    return '<label class="field field--tight">' + esc(label) +
      '<input type="number" class="input" ' + attrs + ' value="' + esc(form[key]) + '" data-input="promoForm.field:' + key + '"></label>';
  }

  function render(s) {
    if (!s.modal || !s.form) return '';
    const D = P();
    const o = App.PSelect.options;
    const f = s.form;
    const edit = s.modal === 'edit';
    return (
      '<div class="backdrop" data-key="promo-modal"><div class="modal promo-modal" role="dialog" aria-modal="true" aria-labelledby="promo-modal-title">' +
      '<div class="modal__head"><div class="promo-modal__head-text">' +
      '<span id="promo-modal-title" class="modal__title">' + (edit ? 'Editar promoción' : 'Nueva promoción') + '</span>' +
      '<span class="modal__sub">Código: <strong>' + esc(D.codeOf(f)) + '</strong></span></div>' +
      '<button type="button" class="close-btn close-btn--sm" title="Cerrar" aria-label="Cerrar" data-click="promoForm.close">' + App.icon('close', 18) + '</button></div>' +
      '<div class="promo-modal__body">' +
      sel('Producto', 'producto', f, o('', D.PRODUCTOS, 'code', 'name'), true) +
      sel('Periodo', 'periodo', f, o('', D.PERIODOS_FORM)) +
      sel('Ciclo', 'ciclo', f, o('', D.CICLOS)) +
      sel('Sede', 'sede', f, o('', D.SEDES, 'name', 'name')) +
      sel('Currículo', 'curr', f, o('Currículo 2025 v2=Currículo 2025 v2|Currículo 2025 v1=Currículo 2025 v1|Currículo 2023=Currículo 2023')) +
      num('N.º de secciones', 'secciones', f, 'min="1" max="12"') +
      num('Capacidad total', 'cap', f, 'min="1"') +
      sel('Estado', 'estado', f, o('', D.ESTADOS), true) +
      (s.formError ? '<div class="form-error" role="alert">' + esc(s.formError) + '</div>' : '') +
      '</div><div class="modal__foot">' +
      '<button type="button" class="btn btn--secondary" data-click="promoForm.close">Cancelar</button>' +
      '<button type="button" class="btn btn--primary" data-click="promoForm.save">' + (edit ? 'Guardar cambios' : 'Crear promoción') + '</button>' +
      '</div></div></div>'
    );
  }

  App.actions.register({
    'promo.new': () => open(null),
    'promo.edit': (ctx) => open(store().get().promos.find((p) => p.id === Number(ctx.arg))),
    'promoForm.close': () => store().set({ modal: null }),
    'promoForm.save': save,
    'promoForm.field': (ctx) => store().set((st) => ({ form: Object.assign({}, st.form, { [ctx.arg]: ctx.value }), formError: '' })),
  });

  App.promocionModal = { render, open };
})();
