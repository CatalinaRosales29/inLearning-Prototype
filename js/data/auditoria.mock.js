/**
 * Registro de auditoría (mock) para Configuración › Auditoría, del más reciente al más antiguo.
 * Reemplazar por un servicio HTTP: GET /auditoria (solo lectura).
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  App.data = App.data || {};

  /** Ámbito del movimiento: se muestra con App.ui.modulo (logo + nombre). */
  const [INL, ZEG, IDAT, CA, SEG] = [
    { id: 'inl', nombre: 'inLearning' },
    { id: 'zegel', nombre: 'Zegel IPAE' },
    { id: 'idat', nombre: 'IDAT' },
    { id: 'ca', nombre: 'Corriente Alterna' },
    { id: 'seg', icon: 'perm', nombre: 'Seguridad' },
  ];

  /** '14:35' -> '02:35 p. m.' */
  function hora12(h) {
    const [hh, mm] = h.split(':');
    return String(hh % 12 || 12).padStart(2, '0') + ':' + mm + (hh < 12 ? ' a. m.' : ' p. m.');
  }

  const MESES = ['Ene.', 'Feb.', 'Mar.', 'Abr.', 'May.', 'Jun.', 'Jul.', 'Ago.', 'Sep.', 'Oct.', 'Nov.', 'Dic.'];
  /** '27/11/2026' -> { iso: '2026-11-27', texto: '27 Nov. 2026' } */
  function fechaDe(dmy) {
    const [d, m, y] = dmy.split('/');
    return { iso: y + '-' + m + '-' + d, texto: d + ' ' + MESES[Number(m) - 1] + ' ' + y };
  }

  // [fecha y hora, usuario, acción, módulo, IP, detalle, cambios: [campo, antes, después]]
  const REGISTROS = [
    ['27/11/2026 09:12', 'Andrea Arcela', 'Inicio de sesión', INL, '190.41.22.10', 'Ingresó a la plataforma con correo y contraseña.'],
    ['27/11/2026 09:05', 'Jorge Paredes', 'Editó periodo 2026-II', ZEG, '190.41.22.35', 'Amplió el plazo de matrícula del periodo.', [['Fin de matrícula', '28/11/2026', '05/12/2026']]],
    ['27/11/2026 08:47', 'Andrea Arcela', 'Creó carrera', IDAT, '190.41.22.10', 'Registró la carrera Ciencia de Datos en el catálogo académico.'],
    ['27/11/2026 08:31', 'Andrea Arcela', 'Asignó rol Docente', INL, '190.41.22.10', 'Cambió el rol de la cuenta de Mariana Flores.', [['Rol', 'Asesor de matrícula', 'Docente']]],
    ['27/11/2026 08:02', 'Sistema', 'Bloqueo por 5 intentos fallidos', SEG, '181.65.140.77', 'Bloqueó durante 30 minutos la cuenta renzo.villanueva@inlearning.edu.pe.'],
    ['26/11/2026 18:40', 'Héctor Salazar', 'Cierre de sesión', INL, '190.41.22.18', 'Cerró su sesión desde el menú de perfil.'],
    ['26/11/2026 17:22', 'Carlos Medina', 'Editó sección A-204', ZEG, '200.37.8.114', 'Aumentó las vacantes de la sección.', [['Vacantes', '30', '35']]],
    ['26/11/2026 16:58', 'Óscar Navarro', 'Creó promoción 2027-I', IDAT, '200.48.91.6', 'Registró la promoción para la sede Lima Centro.'],
    ['26/11/2026 15:36', 'Andrea Arcela', 'Restableció contraseña', SEG, '190.41.22.10', 'Envió el enlace de restablecimiento a Karina Vargas.'],
    ['26/11/2026 14:10', 'Rosa Salinas', 'Aprobó permiso PM-001186', ZEG, '200.37.8.129', 'Aprobó un permiso de convenio empresarial.', [['Estado', 'Pendiente', 'Aprobado']]],
    ['26/11/2026 12:18', 'Valeria Quispe', 'Editó sección C-302', CA, '200.60.15.41', 'Cambió el docente de la sección.', [['Docente', 'Por asignar', 'Diego Huamán']]],
    ['26/11/2026 11:25', 'Lucía Fernández', 'Editó horario', IDAT, '200.48.91.22', 'Movió la clase de Programación I.', [['Día', 'Martes', 'Jueves'], ['Aula', 'B-101', 'B-203']]],
    ['26/11/2026 09:03', 'Lucía Fernández', 'Inicio de sesión', INL, '200.48.91.22', 'Ingresó a la plataforma con correo y contraseña.'],
    ['25/11/2026 19:15', 'Sistema', 'Actualizó interface de matrícula', IDAT, '10.0.4.12', 'Finalizó la actualización programada sin errores.'],
    ['25/11/2026 17:48', 'Andrea Arcela', 'Desactivó usuario', SEG, '190.41.22.10', 'Desactivó la cuenta de Natalia Campos.', [['Estado', 'Activo', 'Inactivo']]],
    ['25/11/2026 16:20', 'Patricia Huamán', 'Registró descuento', ZEG, '200.37.8.140', 'Creó el beneficio Pronto pago para el periodo 2027-I.'],
    ['25/11/2026 12:34', 'Andrea Arcela', 'Editó rol Coordinador académico', SEG, '190.41.22.10', 'Modificó los permisos del rol.', [['Permisos', '22', '24']]],
    ['25/11/2026 10:11', 'Miguel Torres', 'Inicio de sesión', INL, '179.6.44.203', 'Ingresó a la plataforma con correo y contraseña.'],
    ['25/11/2026 08:40', 'Paola Gutiérrez', 'Registró pre matrícula', CA, '200.60.15.58', 'Registró la pre matrícula de 12 estudiantes en la sede Miraflores.'],
    ['24/11/2026 18:05', 'Sistema', 'Bloqueo por 5 intentos fallidos', SEG, '179.6.101.58', 'Bloqueó durante 30 minutos la cuenta karina.vargas@inlearning.edu.pe.'],
    ['24/11/2026 15:52', 'Jorge Paredes', 'Cerró periodo 2026-I', IDAT, '190.41.22.35', 'Cerró el periodo académico.', [['Estado', 'Abierto', 'Cerrado']]],
    ['24/11/2026 14:27', 'Carlos Medina', 'Eliminó sección B-110', ZEG, '200.37.8.114', 'Eliminó una sección sin estudiantes matriculados.'],
    ['24/11/2026 11:40', 'Andrea Arcela', 'Creó usuario', INL, '190.41.22.10', 'Registró la cuenta de Bruno Delgado como Coordinador académico.'],
    ['24/11/2026 09:18', 'Héctor Salazar', 'Exportó reporte de retiros', ZEG, '190.41.22.18', 'Descargó el reporte de retiros por aula del periodo 2026-II.'],
  ].map((r, i) => {
    const f = fechaDe(r[0].split(' ')[0]);
    // fecha: texto de la tabla («27 Nov. 2026») · fechaIso: valor que compara el filtro de calendario (YYYY-MM-DD)
    return { id: i + 1, fecha: f.texto, fechaIso: f.iso, hora: hora12(r[0].split(' ')[1]), usuario: r[1], accion: r[2], modulo: r[3], ip: r[4], detalle: r[5], cambios: r[6] || [] };
  });

  App.data.auditoria = { REGISTROS, MODULOS: [INL, ZEG, IDAT, CA, SEG] };
})();
