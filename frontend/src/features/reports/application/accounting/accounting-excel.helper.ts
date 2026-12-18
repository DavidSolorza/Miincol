import type { AccountingGeneralReport, AccountingObservationRow, AccountingTeamReport } from './accounting-report.types';
import { addSheetBanner, autoFitColumns, downloadExcelWorkbook, styleBoxRow, styleTableHeader, XLS_COLORS } from './accounting-excel-format.helper';
import { appendActivitiesSheet, appendObjectivesSheet, appendObservationsSheet } from './accounting-excel-sheets.helper';

export async function exportAccountingGeneralExcel(report: AccountingGeneralReport): Promise<void> {
  const ExcelJS = (await import('exceljs')).default || (await import('exceljs'));
  const wb = new (ExcelJS as any).Workbook();
  const ws = wb.addWorksheet('Resumen_General', { views: [{ state: 'frozen', ySplit: 12 }] });

  addSheetBanner(ws, report.title.toUpperCase(), `Corte: ${report.generatedAt} • ${report.periodLabel} • Moneda: ${report.currency} • Estado: ${report.overallStatus}`, 11);
  ws.addRow([]);

  const kpiHdr = ws.addRow(['CUADRO DE INDICADORES NACIONALES', 'Valor / Total', 'Moneda / Unidad', 'De dónde sale / Cómo se calcula']);
  ws.mergeCells(kpiHdr.number, 4, kpiHdr.number, 11);
  styleTableHeader(kpiHdr, XLS_COLORS.crimson);

  const startTeamRow = 13;
  const endTeamRow = startTeamRow + Math.max(report.teams.length - 1, 0);
  const kpis: any[][] = [
    ['Presupuesto Consolidado Asignado', report.teams.length ? { formula: `SUM(F${startTeamRow}:F${endTeamRow})` } : 0, 'COP', 'Suma del techo presupuestal asignado a cada equipo en Resumen_General (Col F).'],
    ['Costo Distribuido en Objetivos', report.teams.length ? { formula: `SUM(G${startTeamRow}:G${endTeamRow})` } : 0, 'COP', 'Suma del costo distribuido en todos los objetivos válidos (Hoja Objetivos).'],
    ['Suma Real de Actividades Válidas', report.teams.length ? { formula: `SUM(H${startTeamRow}:H${endTeamRow})` } : 0, 'COP', 'Suma de todas las actividades válidas (Unitario × Veces/año, Hoja Actividades).'],
    ['Descuadre Global (Asignado - Actividades)', report.teams.length ? { formula: `B4-B6` } : 0, 'COP', 'Diferencia entre el Presupuesto Asignado y la Suma de Actividades Válidas.'],
    ['Cobertura de Equipos y Volumen', `${report.includedTeamsCount} con datos / ${report.emptyTeamsCount} sin datos`, `${report.totalObjectivesCount} Obj / ${report.totalActivitiesCount} Act`, 'Conteo real de equipos, objetivos y actividades válidas incluidas en el corte.'],
  ];
  kpis.forEach((k, idx) => {
    const r = ws.addRow(k);
    ws.mergeCells(r.number, 4, r.number, 11);
    styleBoxRow(r, { bg: idx === 3 ? XLS_COLORS.amberSoft : XLS_COLORS.cream, bold: idx === 0 || idx === 3, currencyCols: idx < 4 ? [2] : [] });
  });

  ws.addRow([]);
  const tblHdr = ws.addRow(['Equipo / Ministerio', 'Líder', 'Territorio', '# Obj', '# Act', 'Presupuesto Asignado (COP)', 'Distribuido Obj. (COP)', 'Suma Actividades (COP)', 'Diferencia (COP)', 'Estado Cuadre', 'Origen']);
  styleTableHeader(tblHdr, XLS_COLORS.charcoal);

  report.teams.forEach((t, i) => {
    const rNum = startTeamRow + i;
    const row = ws.addRow([
      t.teamName, t.leader, t.territory, t.validObjectivesCount, t.validActivitiesCount,
      t.assignedBudget, t.distributedObjectivesSum, t.activitiesSum,
      { formula: `F${rNum}-H${rNum}` }, t.reviewState, 'Dashboard + Planes PDM',
    ]);
    styleBoxRow(row, { bg: i % 2 === 0 ? XLS_COLORS.white : XLS_COLORS.cream, currencyCols: [6, 7, 8, 9], statusCol: 10 });
  });

  if (report.teams.length > 0) {
    const totNum = endTeamRow + 1;
    const totRow = ws.addRow([
      'TOTALES NACIONALES', '', '',
      { formula: `SUM(D${startTeamRow}:D${endTeamRow})` }, { formula: `SUM(E${startTeamRow}:E${endTeamRow})` },
      { formula: `SUM(F${startTeamRow}:F${endTeamRow})` }, { formula: `SUM(G${startTeamRow}:G${endTeamRow})` },
      { formula: `SUM(H${startTeamRow}:H${endTeamRow})` }, { formula: `F${totNum}-H${totNum}` },
      report.overallStatus, 'Consolidado nacional',
    ]);
    styleBoxRow(totRow, { bg: XLS_COLORS.amberSoft, bold: true, currencyCols: [6, 7, 8, 9], statusCol: 10 });
  }

  ws.autoFilter = { from: { row: 12, column: 1 }, to: { row: Math.max(endTeamRow, 12), column: 11 } };
  autoFitColumns(ws, 12, 46);

  appendObjectivesSheet(wb, report.teams);
  appendActivitiesSheet(wb, report.teams);
  appendObservationsSheet(wb, report.observations);
  await downloadExcelWorkbook(wb, `Informe_Contable_General_MISINCOL_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export async function exportAccountingTeamExcel(report: AccountingTeamReport): Promise<void> {
  const ExcelJS = (await import('exceljs')).default || (await import('exceljs'));
  const wb = new (ExcelJS as any).Workbook();
  const ws = wb.addWorksheet('Resumen_Equipo');

  addSheetBanner(ws, `INFORME CONTABLE POR EQUIPO — ${report.teamName.toUpperCase()}`, `Líder: ${report.leader} • Territorio: ${report.territory} • Corte: ${report.issuedAt} • Estado: ${report.reviewState}`, 4);
  ws.addRow([]);

  const idHdr = ws.addRow(['FICHA DE IDENTIFICACIÓN DEL EQUIPO', 'Dato Registrado', 'Estado', 'Fuente de Información']);
  styleTableHeader(idHdr, XLS_COLORS.charcoal);
  const idRows = [
    ['Ministerio / Equipo', report.teamName, 'Activo', 'Registro maestro de equipos'],
    ['Líder Principal', report.leader, 'Asignado', 'Ficha de equipo / coordinación'],
    ['Territorio / Región', report.territory, 'Vigente', 'Ubicación territorial registrada'],
    ['Integrantes Registrados', report.members.length ? report.members.join(', ') : 'No registrados en el reporte', report.members.length ? 'Validado' : 'Con observaciones', 'Base de datos de miembros del equipo'],
  ];
  idRows.forEach((r, idx) => styleBoxRow(ws.addRow(r), { bg: idx % 2 === 0 ? XLS_COLORS.white : XLS_COLORS.cream, statusCol: 3 }));

  ws.addRow([]);
  const ctrlHdr = ws.addRow(['CONTROL PRESUPUESTAL Y CONCILIACIÓN', 'Valor / Conteo', 'Conciliación', 'De dónde sale / Cómo se calcula']);
  styleTableHeader(ctrlHdr, XLS_COLORS.crimson);
  const ctrlRows: any[][] = [
    ['Presupuesto Asignado / Techo (COP)', report.assignedBudget, report.reviewState, 'Techo registrado del equipo en el tablero nacional'],
    ['Costo Distribuido en Objetivos (COP)', report.distributedObjectivesSum, 'Ver hoja Objetivos', 'Suma del costo distribuido de todos los objetivos válidos'],
    ['Suma de Actividades Válidas (COP)', report.activitiesSum, 'Ver hoja Actividades', 'Suma de actividades válidas (Unitario × Veces al año)'],
    ['Diferencia (Asignado - Actividades) (COP)', { formula: 'B11-B13' }, { formula: 'IF(B14=0,"Cuadrado","Con diferencia")' }, 'Fórmula B11 - B13 para verificar cuadre contable'],
    ['Objetivos Válidos Incluidos', report.validObjectivesCount, 'Contabilizado', 'Objetivos con título válido en los pilares del equipo'],
    ['Actividades Válidas Incluidas', report.validActivitiesCount, 'Contabilizado', 'Actividades válidas excluyendo filas huérfanas o de prueba'],
    ['Ítems Inválidos / Huérfanos Omitidos', report.omittedItemsCount, report.omittedItemsCount === 0 ? 'Cuadrado' : 'Con observaciones', 'Registros vacíos o de demostración filtrados automáticamente'],
  ];
  ctrlRows.forEach((r, idx) => styleBoxRow(ws.addRow(r), { bg: idx === 3 ? XLS_COLORS.amberSoft : XLS_COLORS.cream, bold: idx === 0 || idx === 3, currencyCols: idx < 4 ? [2] : [], statusCol: idx === 3 || idx === 6 ? 3 : undefined }));
  autoFitColumns(ws, 16, 52);

  const obs: AccountingObservationRow[] = [];
  if (report.differenceAssignedVsActivities !== 0) obs.push({ teamName: report.teamName, category: 'Descuadre Presupuestal', detail: 'Diferencia entre presupuesto asignado y suma de actividades.', difference: report.differenceAssignedVsActivities });
  if (report.omittedItemsCount > 0) obs.push({ teamName: report.teamName, category: 'Ítems Omitidos', detail: `Se omitieron ${report.omittedItemsCount} registro(s) inválido(s) o huérfano(s).`, difference: 0 });
  if (report.zeroCostActivitiesCount > 0) obs.push({ teamName: report.teamName, category: 'Actividades en $0', detail: `${report.zeroCostActivitiesCount} actividad(es) sin costo presupuestado.`, difference: 0 });

  appendObjectivesSheet(wb, [report]);
  appendActivitiesSheet(wb, [report]);
  appendObservationsSheet(wb, obs);

  const slug = report.teamName.replace(/[^a-zA-Z0-9_-]+/g, '_');
  await downloadExcelWorkbook(wb, `Informe_Contable_${slug}_${new Date().toISOString().slice(0, 10)}.xlsx`);
}
