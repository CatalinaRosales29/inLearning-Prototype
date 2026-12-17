/**
 * Usuarios de la plataforma (mock) para Configuración › Usuarios.
 * Reemplazar por un servicio HTTP: GET /usuarios.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  App.data = App.data || {};

  /** Aplicativos en el orden de la columna: sigla del círculo y nombre completo. */
  const APLICATIVOS = [
    { id: 'idat', sigla: 'ID', nombre: 'IDAT' },
    { id: 'zegel', sigla: 'ZE', nombre: 'Zegel IPAE' },
    { id: 'ca', sigla: 'CA', nombre: 'Corriente Alterna' },
    { id: 'its', sigla: 'ITS', nombre: 'ITS' },
  ];

  /** Los perfiles administrativos del sistema más los roles operativos. */
  const ROLES = App.data.accesos.PERFILES.map((p) => p.label).concat(['Coordinador académico', 'Asesor de matrícula']);
  const [GEN, SEDE, MSEDE, MINST, COORD, ASES] = ROLES;

  const USUARIOS = [
    ['Andrea Arcela', 'admin', GEN, 'idat zegel ca its'],
    ['Carlos Medina', 'sede', SEDE, 'zegel'],
    ['Rosa Salinas', 'multisede', MSEDE, 'zegel'],
    ['Jorge Paredes', 'instituciones', MINST, 'idat zegel'],
    ['Lucía Fernández', 'lucia.fernandez', COORD, 'idat'],
    ['Miguel Torres', 'miguel.torres', ASES, 'zegel its'],
    ['Valeria Quispe', 'valeria.quispe', COORD, 'ca'],
    ['Diego Ramírez', 'diego.ramirez', SEDE, 'its'],
    ['Camila Rojas', 'camila.rojas', ASES, 'idat zegel ca'],
    ['Fernando Castillo', 'fernando.castillo', MSEDE, 'idat'],
    ['Patricia Huamán', 'patricia.huaman', COORD, 'zegel ca'],
    ['Renzo Villanueva', 'renzo.villanueva', ASES, 'its', 'Inactivo'],
    ['Gabriela Mendoza', 'gabriela.mendoza', MINST, 'ca its'],
    ['Luis Cárdenas', 'luis.cardenas', SEDE, 'idat'],
    ['Mariana Flores', 'mariana.flores', ASES, 'zegel'],
    ['Álvaro Espinoza', 'alvaro.espinoza', COORD, 'its'],
    ['Daniela Chávez', 'daniela.chavez', ASES, 'idat its'],
    ['Sebastián León', 'sebastian.leon', MSEDE, 'its'],
    ['Karina Vargas', 'karina.vargas', SEDE, 'ca', 'Inactivo'],
    ['Óscar Navarro', 'oscar.navarro', COORD, 'idat zegel'],
    ['Paola Gutiérrez', 'paola.gutierrez', ASES, 'ca'],
    ['Héctor Salazar', 'hector.salazar', GEN, 'idat zegel ca its'],
    ['Natalia Campos', 'natalia.campos', ASES, 'zegel', 'Inactivo'],
    ['Bruno Delgado', 'bruno.delgado', COORD, 'ca its'],
  ].map((u, i) => ({ id: i + 1, nombre: u[0], correo: u[1] + '@inlearning.edu.pe', rol: u[2], apps: u[3].split(' '), estado: u[4] || 'Activo' }));

  App.data.usuarios = { APLICATIVOS, ROLES, ESTADOS: ['Activo', 'Inactivo'], USUARIOS };
})();
