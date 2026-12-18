import type { AccountingGeneralReport } from './accounting-report.types';

export async function exportAccountingGeneralExcel(report: AccountingGeneralReport): Promise<void> {
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();

  // 1. Hoja Resumen_General con KPIs y fórmulas
  const summaryRows: any[][] = [
    [report.title],
    ['Fecha de corte', report.generatedAt, 'Periodo', report.periodLabel, 'Moneda', report.currency, 'Estado', report.overallStatus],
    [],
    ['Equipo / Ministerio', 'Líder', 'Territorio', '# Objetivos', '# Actividades', 'Presupuesto Asignado', 'Costo Distribuido Obj.', 'Suma Actividades', 'Diferencia (Techo - Act.)', 'Estado'],
  ];

  const startRow = 5;
  report.teams.forEach((t, idx) => {
    const r = startRow + idx;
    summaryRows.push([
      t.teamName, t.leader, t.territory, t.validObjectivesCount, t.validActivitiesCount,
      t.assignedBudget, t.distributedObjectivesSum, t.activitiesSum,
      { f: `F${r}-H${r}` }, t.reviewState,
    ]);
  });

  const endRow = startRow + Math.max(report.teams.length - 1, 0);
  const totRow = endRow + 1;
  if (report.teams.length > 0) {
    summaryRows.push([
      'TOTALES NACIONALES', '', '',
      { f: `SUM(D${startRow}:D${endRow})` },
      { f: `SUM(E${startRow}:E${endRow})` },
      { f: `SUM(F${startRow}:F${endRow})` },
      { f: `SUM(G${startRow}:G${endRow})` },
      { f: `SUM(H${startRow}:H${endRow})` },
      { f: `F${totRow}-H${totRow}` },
      report.overallStatus,
    ]);
  }
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumen_General');

  // 2. Hoja Objetivos
  const objRows: any[][] = [['Equipo', 'Pilar', 'Objetivo', 'Costo distribuido', 'Suma actividades asociadas', 'Diferencia']];
  let objRowIdx = 2;
  for (const t of report.teams) {
    for (const o of t.objectives) {
      objRows.push([t.teamName, o.pillarName, o.title, o.distributedCost, o.activitiesSum, { f: `D${objRowIdx}-E${objRowIdx}` }]);
      objRowIdx++;
    }
  }
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(objRows), 'Objetivos');

  // 3. Hoja Actividades (lista plana para tablas dinámicas)
  const actRows: any[][] = [['Equipo', 'Pilar', 'Objetivo', '#', 'Actividad', 'Responsable', 'Estado', 'Costo presupuestado']];
  for (const t of report.teams) {
    for (const o of t.objectives) {
      for (const a of o.activities) {
        actRows.push([t.teamName, o.pillarName, o.title, a.itemNumber, a.description, a.responsible, a.state, a.budgetedCost]);
      }
    }
  }
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(actRows), 'Actividades');

  // 4. Hoja Observaciones_Cuadre
  const obsRows: any[][] = [['Equipo', 'Categoría', 'Detalle', 'Diferencia (COP)']];
  if (report.observations.length === 0) {
    obsRows.push(['Todos los equipos', 'Conciliación', 'Sin descuadres ni registros inválidos detectados.', 0]);
  } else {
    for (const obs of report.observations) obsRows.push([obs.teamName, obs.category, obs.detail, obs.difference]);
  }
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(obsRows), 'Observaciones_Cuadre');

  const dateTag = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `Informe_Contable_General_MISINCOL_${dateTag}.xlsx`);
}
