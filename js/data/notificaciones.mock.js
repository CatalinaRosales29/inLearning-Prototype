/**
 * Notificaciones del navbar (mock), de la más reciente a la más antigua.
 * Reemplazar por un servicio HTTP: GET /notificaciones y PATCH /notificaciones/:id { leida }.
 *
 * clase:     'persona' (avatar circular con iniciales) | 'sistema' (caja cuadrada con ícono)
 * tono:      'marca' (tonos 50/700 de la institución activa) | 'neutro' (#F4F4F5 / gris)
 * actor:     nombre destacado al inicio del texto (opcional) · texto: resto de la frase
 * ambito:    instituto o módulo del metadato («Zegel IPAE · Hace 8 min»)
 * solicitud: muestra «Aprobar» y «Revisar», y la incluye en la pestaña Solicitudes
 * inst:      institución del aviso (zegel | idat | ca | its); sin inst = aviso general del sistema.
 *            Dentro de una institución se ven los suyos y los generales; en Configuración, el consolidado.
 * ir:        opción que abre al hacer clic (desde Configuración abre la institución del aviso)
 * sede, cod: solo en avisos de una sede; App.access muestra los de las sedes asignadas.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  App.data = App.data || {};

  const conId = (n, i) => Object.assign({ id: i + 1 }, n);

  /** Bandeja consolidada, de la más reciente a la más antigua. */
  const BANDEJA = [
    { clase: 'persona', iniciales: 'CM', tono: 'marca', actor: 'Carlos Mendoza', texto: 'solicitó reingreso tras 1 año de reserva', ambito: 'Zegel IPAE', time: 'Hace 8 min', solicitud: true, ir: 'preMat', inst: 'zegel' },
    { clase: 'persona', iniciales: 'AP', tono: 'marca', actor: 'Ana Paredes', texto: 'solicitó reserva de matrícula por un semestre', ambito: 'Corriente Alterna', time: 'Hace 20 min', solicitud: true, ir: 'preMat', inst: 'ca' },
    { clase: 'sistema', icono: 'calendar', tono: 'marca', texto: 'La matrícula regular 2026-II cierra en 3 días', ambito: 'IDAT', time: 'Hace 35 min', ir: 'perm', inst: 'idat' },
    { clase: 'persona', iniciales: 'LR', tono: 'marca', actor: 'Luis Ramírez', texto: 'solicitó cambio de horario al turno noche', ambito: 'ITS', time: 'Hace 50 min', solicitud: true, ir: 'cambioHor', inst: 'its' },
    { clase: 'persona', iniciales: 'MF', tono: 'neutro', actor: 'Mariana Flores', texto: 'fue asignada como Coordinadora Académica', ambito: 'Seguridad', time: 'Hace 1 h', ir: 'usuarios' },
    { clase: 'sistema', icono: 'perm', tono: 'neutro', texto: 'Cuenta bloqueada: renzo.villanueva acumuló 5 intentos fallidos', ambito: 'Auditoría', time: 'Hace 2 h', ir: 'auditoria', leida: true },
  ];

  /** Gestión académica: avisos de la institución abierta (App.access recorta los que el perfil no puede abrir). */
  App.data.notificaciones = BANDEJA.map(conId);
  /** Configuración general: avisos de administración y de todas las instituciones. */
  App.data.notificacionesConfig = BANDEJA.map(conId);
})();
