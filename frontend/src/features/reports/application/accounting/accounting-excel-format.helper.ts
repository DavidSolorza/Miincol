export function finalizeWorksheet(
  XLSX: any,
  rows: any[][],
  opts: { currencyCols?: number[]; currencyRowRange?: [number, number]; autoFilterRow?: number; colCount?: number } = {}
): any {
  const ws = XLSX.utils.aoa_to_sheet(rows);
  const maxCols = opts.colCount || Math.max(1, ...rows.map((r) => r.length));

  // Ajusta ancho de columnas automáticamente según el contenido
  ws['!cols'] = Array.from({ length: maxCols }, (_, colIdx) => {
    let maxLen = 12;
    for (const row of rows) {
      const cell = row[colIdx];
      const text = cell && typeof cell === 'object' && 'f' in cell ? '$ 999.999.999' : String(cell ?? '');
      if (text.length > maxLen) maxLen = text.length;
    }
    return { wch: Math.min(Math.max(maxLen + 3, 12), 55) };
  });

  // Aplica formato moneda COP a las columnas indicadas
  if (opts.currencyCols && opts.currencyCols.length > 0 && ws['!ref']) {
    const range = XLSX.utils.decode_range(ws['!ref']);
    const minR = opts.currencyRowRange ? opts.currencyRowRange[0] : range.s.r;
    const maxR = opts.currencyRowRange ? opts.currencyRowRange[1] : range.e.r;
    for (let r = minR; r <= Math.min(maxR, range.e.r); r++) {
      for (const c of opts.currencyCols) {
        const addr = XLSX.utils.encode_cell({ r, c });
        const cell = ws[addr];
        if (cell && (cell.t === 'n' || cell.f)) {
          cell.z = '"$"#,##0';
        }
      }
    }
  }

  // Activa autofiltro en la fila de encabezados de tabla
  if (opts.autoFilterRow !== undefined && rows.length > opts.autoFilterRow + 1) {
    const startAddr = XLSX.utils.encode_cell({ r: opts.autoFilterRow, c: 0 });
    const endAddr = XLSX.utils.encode_cell({ r: rows.length - 1, c: maxCols - 1 });
    ws['!autofilter'] = { ref: `${startAddr}:${endAddr}` };
  }

  return ws;
}
