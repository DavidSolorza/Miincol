export const XLS_COLORS = {
  crimson: 'FF8B251E',
  charcoal: 'FF1C1917',
  cream: 'FFFAF7F2',
  amberSoft: 'FFFEF3C7',
  purpleSoft: 'FFF3E8FF',
  emeraldBg: 'FFECFDF5',
  emeraldTxt: 'FF047857',
  roseBg: 'FFFEF2F2',
  roseTxt: 'FFBE123C',
  white: 'FFFFFFFF',
  muted: 'FF57534E',
  border: 'FFD6D3D1',
};

const THIN_BORDER = {
  top: { style: 'thin' as const, color: { argb: XLS_COLORS.border } },
  left: { style: 'thin' as const, color: { argb: XLS_COLORS.border } },
  bottom: { style: 'thin' as const, color: { argb: XLS_COLORS.border } },
  right: { style: 'thin' as const, color: { argb: XLS_COLORS.border } },
};

export function addSheetBanner(ws: any, title: string, subtitle: string, colCount: number): void {
  const r1 = ws.addRow([title]);
  ws.mergeCells(r1.number, 1, r1.number, colCount);
  r1.height = 28;
  const c1 = r1.getCell(1);
  c1.font = { name: 'Calibri', size: 13, bold: true, color: { argb: XLS_COLORS.white } };
  c1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: XLS_COLORS.crimson } };
  c1.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

  const r2 = ws.addRow([subtitle]);
  ws.mergeCells(r2.number, 1, r2.number, colCount);
  r2.height = 20;
  const c2 = r2.getCell(1);
  c2.font = { name: 'Calibri', size: 9.5, italic: true, color: { argb: XLS_COLORS.muted } };
  c2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: XLS_COLORS.cream } };
  c2.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  c2.border = THIN_BORDER;
}

export function styleTableHeader(row: any, bgArgb = XLS_COLORS.charcoal): void {
  row.height = 24;
  row.eachCell((cell: any) => {
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: XLS_COLORS.white } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgArgb } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = THIN_BORDER;
  });
}

export function styleBoxRow(row: any, opts: { bg?: string; bold?: boolean; currencyCols?: number[]; statusCol?: number } = {}): void {
  row.height = 20;
  row.eachCell({ includeEmpty: true }, (cell: any, colNumber: number) => {
    cell.font = { name: 'Calibri', size: 10, bold: Boolean(opts.bold), color: { argb: XLS_COLORS.charcoal } };
    if (opts.bg) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: opts.bg } };
    cell.border = THIN_BORDER;
    cell.alignment = { vertical: 'middle', wrapText: true, horizontal: opts.currencyCols?.includes(colNumber) ? 'right' : 'left' };
    if (opts.currencyCols?.includes(colNumber)) cell.numFmt = '"$"#,##0';
    if (opts.statusCol === colNumber) {
      const val = String(cell.value?.result ?? cell.value ?? '').toLowerCase();
      const ok = val.includes('cuadrado') || val.includes('validado') || val.includes('conciliado');
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ok ? XLS_COLORS.emeraldBg : XLS_COLORS.roseBg } };
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: ok ? XLS_COLORS.emeraldTxt : XLS_COLORS.roseTxt } };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
    }
  });
}

export function autoFitColumns(ws: any, minWidth = 12, maxWidth = 48): void {
  ws.columns?.forEach((col: any) => {
    let best = minWidth;
    col.eachCell?.({ includeEmpty: false }, (cell: any, rowNumber: number) => {
      if (rowNumber <= 2) return; // omite banners combinados
      const raw = cell.value && typeof cell.value === 'object' && 'formula' in cell.value ? '$ 999.999.999' : String(cell.value ?? '');
      if (raw.length + 3 > best) best = raw.length + 3;
    });
    col.width = Math.min(best, maxWidth);
  });
}

export async function downloadExcelWorkbook(wb: any, fileName: string): Promise<void> {
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 15000);
}
