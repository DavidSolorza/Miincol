import type { AccountingGeneralReport, AccountingTeamReport } from './accounting-report.types';
import { finalizeWorksheet } from './accounting-excel-format.helper';

function buildObjectivesSheetRows(teams: AccountingTeamReport[]): any[][] {
  const rows: any[][] = [['Equipo', 'Pilar', '# Obj', 'Objetivo', '# Actividades', 'Costo distribuido (COP)', 'Suma actividades (COP)', 'Diferencia (COP)', 'Estado Cuadre']];
  let rIdx = 2;
  for (const t of teams) {
    for (const o of t.objectives) {
      rows.push([
        t.teamName, o.pillarName, o.objectiveNumber, o.title, o.activities.length,
        o.distributedCost, o.activitiesSum, { f: `F${rIdx}-G${rIdx}` },
        { f: `IF(H${rIdx}=0,"Cuadrado","Con diferencia")` },
      ]);
      rIdx++;
    }
  }
  if (rIdx > 2) {
    const last = rIdx - 1;
    rows.push(['TOTALES', '', '', '', { f: `SUM(E2:E${last})` }, { f: `SUM(F2:F${last})` }, { f: `SUM(G2:G${last})` }, { f: `F${rIdx}-G${rIdx}` }, '']);
  }
  return rows;
}

function buildActivitiesSheetRows(teams: AccountingTeamReport[]): any[][] {
  const rows: any[][] = [['Equipo', 'Líder', 'Territorio', 'Pilar', '# Obj', 'Objetivo', '#', 'Actividad', 'Responsable', 'Estado', 'Costo presupuestado (COP)']];
  let rIdx = 2;
  for (const t of teams) {
    for (const o of t.objectives) {
      for (const a of o.activities) {
        rows.push([t.teamName, t.leader, t.territory, o.pillarName, o.objectiveNumber, o.title, a.itemNumber, a.description, a.responsible, a.state, a.budgetedCost]);
        rIdx++;
      }
    }
  }
  if (rIdx > 2) {
    rows.push(['TOTAL ACTIVIDADES', '', '', '', '', '', '', '', '', '', { f: `SUM(K2:K${rIdx - 1})` }]);
  }
  return rows;
}

function buildTeamObservationsRows(t: AccountingTeamReport): any[][] {
  const rows: any[][] = [['Equipo', 'Categoría', 'Detalle', 'Diferencia (COP)']];
  if (t.differenceAssignedVsActivities !== 0) rows.push([t.teamName, 'Descuadre Presupuestal', 'Diferencia entre presupuesto asignado y suma de actividades.', t.differenceAssignedVsActivities]);
  if (t.omittedItemsCount > 0) rows.push([t.teamName, 'Ítems Omitidos', `Se omitieron ${t.omittedItemsCount} registro(s) inválido(s) o huérfano(s).`, 0]);
  if (t.zeroCostActivitiesCount > 0) rows.push([t.teamName, 'Actividades en $0', `${t.zeroCostActivitiesCount} actividad(es) sin costo presupuestado.`, 0]);
  if (rows.length === 1) rows.push([t.teamName, 'Conciliación', 'Sin descuadres ni observaciones pendientes.', 0]);
  return rows;
}

export async function exportAccountingGeneralExcel(report: AccountingGeneralReport): Promise<void> {
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();

  const summaryRows: any[][] = [
    [report.title],
    ['Fecha de corte', report.generatedAt, 'Periodo', report.periodLabel, 'Moneda', report.currency, 'Estado', report.overallStatus],
    ['Equipos con datos', report.includedTeamsCount, 'Equipos sin datos', report.emptyTeamsCount, 'Objetivos', report.totalObjectivesCount, 'Actividades', report.totalActivitiesCount],
    [],
    ['Equipo / Ministerio', 'Líder', 'Territorio', '# Objetivos', '# Actividades', 'Presupuesto Asignado (COP)', 'Costo Distribuido Obj. (COP)', 'Suma Actividades (COP)', 'Diferencia (COP)', 'Estado'],
  ];
  const start = 6;
  report.teams.forEach((t, i) => {
    const r = start + i;
    summaryRows.push([t.teamName, t.leader, t.territory, t.validObjectivesCount, t.validActivitiesCount, t.assignedBudget, t.distributedObjectivesSum, t.activitiesSum, { f: `F${r}-H${r}` }, t.reviewState]);
  });
  const end = start + Math.max(report.teams.length - 1, 0);
  const tot = end + 1;
  if (report.teams.length > 0) {
    summaryRows.push(['TOTALES NACIONALES', '', '', { f: `SUM(D${start}:D${end})` }, { f: `SUM(E${start}:E${end})` }, { f: `SUM(F${start}:F${end})` }, { f: `SUM(G${start}:G${end})` }, { f: `SUM(H${start}:H${end})` }, { f: `F${tot}-H${tot}` }, report.overallStatus]);
  }
  XLSX.utils.book_append_sheet(wb, finalizeWorksheet(XLSX, summaryRows, { currencyCols: [5, 6, 7, 8], autoFilterRow: 4, colCount: 10 }), 'Resumen_General');
  XLSX.utils.book_append_sheet(wb, finalizeWorksheet(XLSX, buildObjectivesSheetRows(report.teams), { currencyCols: [5, 6, 7], autoFilterRow: 0, colCount: 9 }), 'Objetivos');
  XLSX.utils.book_append_sheet(wb, finalizeWorksheet(XLSX, buildActivitiesSheetRows(report.teams), { currencyCols: [10], autoFilterRow: 0, colCount: 11 }), 'Actividades');

  const obsRows: any[][] = [['Equipo', 'Categoría', 'Detalle', 'Diferencia (COP)']];
  if (report.observations.length === 0) obsRows.push(['Todos los equipos', 'Conciliación', 'Sin descuadres ni registros inválidos detectados.', 0]);
  else for (const o of report.observations) obsRows.push([o.teamName, o.category, o.detail, o.difference]);
  XLSX.utils.book_append_sheet(wb, finalizeWorksheet(XLSX, obsRows, { currencyCols: [3], autoFilterRow: 0, colCount: 4 }), 'Observaciones_Cuadre');

  XLSX.writeFile(wb, `Informe_Contable_General_MISINCOL_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export async function exportAccountingTeamExcel(report: AccountingTeamReport): Promise<void> {
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();

  const summaryRows: any[][] = [
    [`Informe Contable — ${report.teamName}`],
    ['Líder', report.leader, 'Territorio', report.territory, 'Corte', report.issuedAt, 'Estado', report.reviewState],
    ['Integrantes', report.members.length ? report.members.join(', ') : 'No registrados en el reporte'],
    [],
    ['Concepto', 'Valor / Conteo', 'Observación'],
    ['Presupuesto Asignado / Techo (COP)', report.assignedBudget, 'Techo registrado del equipo'],
    ['Costo Distribuido en Objetivos (COP)', report.distributedObjectivesSum, 'Suma de objetivos válidos'],
    ['Suma de Actividades Válidas (COP)', report.activitiesSum, 'Suma de actividades presupuestadas'],
    ['Diferencia (Techo - Actividades) (COP)', { f: 'B6-B8' }, { f: 'IF(B9=0,"Cuadrado","Con diferencia")' }],
    ['Cantidad de Objetivos Válidos', report.validObjectivesCount, ''],
    ['Cantidad de Actividades Válidas', report.validActivitiesCount, ''],
    ['Ítems Inválidos / Huérfanos Omitidos', report.omittedItemsCount, ''],
  ];
  XLSX.utils.book_append_sheet(wb, finalizeWorksheet(XLSX, summaryRows, { currencyCols: [1], currencyRowRange: [5, 8], colCount: 3 }), 'Resumen_Equipo');
  XLSX.utils.book_append_sheet(wb, finalizeWorksheet(XLSX, buildObjectivesSheetRows([report]), { currencyCols: [5, 6, 7], autoFilterRow: 0, colCount: 9 }), 'Objetivos');
  XLSX.utils.book_append_sheet(wb, finalizeWorksheet(XLSX, buildActivitiesSheetRows([report]), { currencyCols: [10], autoFilterRow: 0, colCount: 11 }), 'Actividades');
  XLSX.utils.book_append_sheet(wb, finalizeWorksheet(XLSX, buildTeamObservationsRows(report), { currencyCols: [3], autoFilterRow: 0, colCount: 4 }), 'Observaciones_Cuadre');

  const slug = report.teamName.replace(/[^a-zA-Z0-9_-]+/g, '_');
  XLSX.writeFile(wb, `Informe_Contable_${slug}_${new Date().toISOString().slice(0, 10)}.xlsx`);
}
