/**
 * Notificaciones del navbar (mock), de la más reciente a la más antigua.
 * Reemplazar por un servicio HTTP: GET /notificaciones y PATCH /notificaciones/:id { leida }.
 *
 * tipo:   'critica' | 'vence' | 'permiso' | 'ok' (define ícono y color en js/layout/notificaciones.js)
 * modulo: texto del badge (instituto o módulo)
 * enlace: texto de la acción · ir: opción que abre, o 'descargar' para bajar el reporte
 * sede, cod: solo en avisos de una sede; App.access muestra los de las sedes asignadas.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  App.data = App.data || {};

  const conId = (n, i) => Object.assign({ id: i + 1 }, n);

  /** Gestión académica: avisos de la institución abierta. */
  App.data.notificaciones = [
    { tipo: 'critica', titulo: 'Cuenta bloqueada', desc: 'Se registraron 5 intentos fallidos de acceso con una misma cuenta.', modulo: 'Seguridad', time: 'Hace 8 min', enlace: 'Ver en Auditoría', ir: 'auditoria' },
    { tipo: 'critica', titulo: 'Promoción casi sin vacantes', desc: 'DSI-2026II-LCE-I alcanzó el 93% de ocupación.', modulo: 'Programación', time: 'Hace 12 min', enlace: 'Ir a Promociones', ir: 'promos', sede: 'Lima Centro', cod: 'LCE' },
    { tipo: 'vence', titulo: 'La matrícula cierra en 3 días', desc: 'Revisa los permisos del periodo 2026-II antes del cierre.', modulo: 'Matrícula', time: 'Hace 35 min', enlace: 'Ir a Matrícula', ir: 'perm' },
    { tipo: 'permiso', titulo: 'Permisos por revisar', desc: 'Hay solicitudes de permiso de matrícula pendientes de aprobación.', modulo: 'Matrícula', time: 'Hace 1 h', enlace: 'Revisar permisos', ir: 'perm' },
    { tipo: 'ok', titulo: 'Reporte de ocupación listo', desc: 'Incluye vacantes y matriculados por promoción.', modulo: 'Reportes', time: 'Hace 2 h', enlace: 'Descargar reporte', ir: 'descargar' },
    { tipo: 'vence', titulo: 'Malla curricular por actualizar', desc: 'CON-2026II-LCE-IV sigue con el Currículo 2023.', modulo: 'Malla Curricular', time: 'Hace 3 h', enlace: 'Ir a Promociones', ir: 'promos', sede: 'Lima Centro', cod: 'LCE' },
    { tipo: 'ok', titulo: 'Actualización de interface completada', desc: 'El proceso programado terminó sin errores.', modulo: 'Procesos', time: 'Ayer', enlace: 'Ver proceso', ir: 'intUpd', leida: true },
    { tipo: 'ok', titulo: 'Docente asignado', desc: 'La sección ADM-2026II-SJL-II-S02 ya tiene docente.', modulo: 'Programación', time: 'Ayer', enlace: 'Ir a Secciones', ir: 'secs', sede: 'San Juan de Lurigancho', cod: 'SJL', leida: true },
  ].map(conId);

  /** Configuración general: avisos de administración y de todas las instituciones (inst: la que abre el enlace). */
  App.data.notificacionesConfig = [
    { tipo: 'critica', titulo: 'Cuenta bloqueada', desc: 'renzo.villanueva acumuló 5 intentos fallidos de acceso.', modulo: 'Seguridad', time: 'Hace 8 min', enlace: 'Ver en Auditoría', ir: 'auditoria' },
    { tipo: 'vence', titulo: 'La matrícula cierra en 3 días', desc: 'Revisa los permisos del periodo 2026-II antes del cierre.', modulo: 'Zegel IPAE', time: 'Hace 35 min', enlace: 'Ir a Matrícula', ir: 'perm', inst: 'zegel' },
    { tipo: 'permiso', titulo: 'Rol actualizado', desc: 'Mariana Flores pasó de Asesor de matrícula a Docente.', modulo: 'Seguridad', time: 'Hace 1 h', enlace: 'Ver en Auditoría', ir: 'auditoria' },
    { tipo: 'ok', titulo: 'Reporte de auditoría listo', desc: 'Incluye los accesos y cambios registrados en la plataforma.', modulo: 'Reportes', time: 'Hace 2 h', enlace: 'Descargar reporte', ir: 'descargar' },
    { tipo: 'vence', titulo: 'Malla curricular por asignar', desc: 'La carrera Ciencia de Datos aún no tiene promociones.', modulo: 'IDAT', time: 'Hace 3 h', enlace: 'Ir a Promociones', ir: 'promos', inst: 'idat' },
    { tipo: 'ok', titulo: 'Interface de matrícula actualizada', desc: 'El proceso programado terminó sin errores.', modulo: 'IDAT', time: 'Ayer', enlace: 'Ver en Auditoría', ir: 'auditoria', leida: true },
    { tipo: 'permiso', titulo: 'Usuario creado', desc: 'Bruno Delgado ya puede ingresar a sus aplicativos.', modulo: 'Seguridad', time: 'Ayer', enlace: 'Ver usuarios', ir: 'usuarios', leida: true },
  ].map(conId);
})();
