/**
 * Exportación de la auditoría: CSV (se abre en Excel) y PDF (A4 horizontal), sin librerías externas.
 * En Angular / backend: GET /auditoria/export?formato=csv|pdf.
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});

  // [título, valor, ancho de la columna en el PDF (pt)]
  const COLS = [
    ['Fecha', (r) => r.fecha, 55],
    ['Hora', (r) => r.hora, 55],
    ['Usuario', (r) => r.usuario, 85],
    ['Acción', (r) => r.accion, 155],
    ['Módulo', (r) => r.modulo.nombre, 80],
    ['IP', (r) => r.ip, 70],
    ['Detalle', (r) => [r.detalle].concat(r.cambios.map((c) => c[0] + ': ' + c[1] + ' > ' + c[2])).join(' · '), 262],
  ];

  function descargar(partes, tipo, ext) {
    const url = URL.createObjectURL(new Blob(partes, { type: tipo }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'auditoria.' + ext;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /** UTF-8 con BOM para que Excel respete las tildes. */
  function csv(rows) {
    const filas = [COLS.map((c) => c[0])].concat(rows.map((r) => COLS.map((c) => c[1](r))));
    const texto = filas.map((f) => f.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\r\n');
    descargar(['﻿' + texto], 'text/csv;charset=utf-8', 'csv');
  }

  /* ------------------------------ PDF ------------------------------- */
  const W = 842;
  const H = 595;
  const M = 40;
  const TAM = 8;
  const INTERLINEA = 11;

  const medidor = document.createElement('canvas').getContext('2d');
  function ancho(t, negrita) {
    medidor.font = (negrita ? 'bold ' : '') + '100px Helvetica, Arial, sans-serif';
    return (medidor.measureText(t).width * TAM) / 100;
  }

  /** Parte un texto en las líneas que caben en el ancho de la columna. */
  function lineas(texto, max, negrita) {
    const out = [''];
    texto.split(' ').forEach((p) => {
      const prueba = out[out.length - 1] ? out[out.length - 1] + ' ' + p : p;
      if (out[out.length - 1] && ancho(prueba, negrita) > max) out.push(p);
      else out[out.length - 1] = prueba;
    });
    return out;
  }

  // Las fuentes estándar del PDF usan Latin-1: cubre el español.
  const lit = (t) => '(' + t.replace(/[^\x20-\xFF]/g, '?').replace(/[\\()]/g, '\\$&') + ')';
  const pon = (t, x, y, tam, negrita) => 'BT /' + (negrita ? 'F2' : 'F1') + ' ' + tam + ' Tf ' + x + ' ' + y + ' Td ' + lit(t) + ' Tj ET\n';
  const raya = (y) => '0.83 G 0.5 w ' + M + ' ' + y + ' m ' + (W - M) + ' ' + y + ' l S\n';

  function paginas(rows) {
    const out = [];
    let y = 0;
    const fila = (celdas, negrita) => {
      let x = M;
      celdas.forEach((ls, i) => {
        ls.forEach((l, j) => { out[out.length - 1] += pon(l, x, y - j * INTERLINEA, TAM, negrita || COLS[i][0] === 'Usuario'); });
        x += COLS[i][2];
      });
      y -= Math.max.apply(null, celdas.map((c) => c.length)) * INTERLINEA;
      out[out.length - 1] += raya(y + 2);
      y -= INTERLINEA;
    };
    const nueva = () => {
      out.push(pon('Auditoría', M, H - M - 8, 16, true) + pon('Registro de accesos y cambios realizados en la plataforma.', M, H - M - 24, 9));
      y = H - M - 50;
      fila(COLS.map((c) => [c[0]]), true);
    };
    nueva();
    rows.forEach((r) => {
      const celdas = COLS.map((c) => lineas(c[1](r), c[2] - 8, c[0] === 'Usuario'));
      if (y - Math.max.apply(null, celdas.map((c) => c.length)) * INTERLINEA < M) nueva();
      fila(celdas);
    });
    return out.map((p, i) => p + pon('Página ' + (i + 1) + ' de ' + out.length, M, 24, TAM));
  }

  function pdf(rows) {
    const pags = paginas(rows);
    const kids = pags.map((p, i) => 5 + i * 2 + ' 0 R').join(' ');
    const objs = [
      '<</Type/Catalog/Pages 2 0 R>>',
      '<</Type/Pages/Count ' + pags.length + '/Kids[' + kids + ']>>',
      '<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>',
      '<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>',
    ];
    pags.forEach((p, i) => {
      objs.push('<</Type/Page/Parent 2 0 R/MediaBox[0 0 ' + W + ' ' + H + ']/Resources<</Font<</F1 3 0 R/F2 4 0 R>>>>/Contents ' + (6 + i * 2) + ' 0 R>>');
      objs.push('<</Length ' + p.length + '>>stream\n' + p + 'endstream');
    });
    let doc = '%PDF-1.4\n';
    const pos = objs.map((o, i) => {
      const inicio = doc.length;
      doc += i + 1 + ' 0 obj\n' + o + '\nendobj\n';
      return String(inicio).padStart(10, '0') + ' 00000 n \n';
    });
    const xref = doc.length;
    doc += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + pos.join('') + 'trailer<</Size ' + (objs.length + 1) + '/Root 1 0 R>>\nstartxref\n' + xref + '\n%%EOF';
    // Un byte por carácter: así las posiciones de la tabla xref son exactas.
    descargar([Uint8Array.from(doc, (c) => c.charCodeAt(0))], 'application/pdf', 'pdf');
  }

  App.auditoriaExport = { csv, pdf };
})();
