import type { AccountingObservationRow, AccountingTeamReport } from './accounting-report.types';
import { addSheetBanner, autoFitColumns, styleBoxRow, styleTableHeader, XLS_COLORS } from './accounting-excel-format.helper';

export function appendObjectivesSheet(wb: any, teams: AccountingTeamReport[]): void {
  const ws = wb.addWorksheet('Objetivos', { views: [{ state: 'frozen', ySplit: 4 }] });
  addSheetBanner(ws, 'DESGLOSE POR OBJETIVOS ESTRATÉGICOS', 'Origen: Suma de actividades válidas por objetivo (Costo Distribuido vs. Suma Actividades).', 10);
  ws.addRow([]);
  const hdr = ws.addRow(['Equipo', 'Pilar', '# Obj', 'Objetivo', '# Act.', 'Costo Distribuido (COP)', 'Suma Actividades (COP)', 'Diferencia (COP)', 'Estado Cuadre', 'Origen del Cálculo']);
  styleTableHeader(hdr, XLS_COLORS.crimson);

  let r = 5;
  for (const t of teams) {
    for (const o of t.objectives) {
      const row = ws.addRow([
        t.teamName, o.pillarName, o.objectiveNumber, o.title, o.activities.length,
        o.distributedCost, o.activitiesSum, { formula: `F${r}-G${r}` },
        { formula: `IF(H${r}=0,"Cuadrado","Con diferencia")` },
        'Suma de actividades válidas del objetivo',
      ]);
      styleBoxRow(row, { bg: r % 2 === 0 ? XLS_COLORS.cream : XLS_COLORS.white, currencyCols: [6, 7, 8], statusCol: 9 });
      r++;
    }
  }
  if (r > 5) {
    const tot = ws.addRow(['TOTALES OBJETIVOS', '', '', '', { formula: `SUM(E5:E${r - 1})` }, { formula: `SUM(F5:F${r - 1})` }, { formula: `SUM(G5:G${r - 1})` }, { formula: `F${r}-G${r}` }, '', 'Consolidado hoja Objetivos']);
    styleBoxRow(tot, { bg: XLS_COLORS.amberSoft, bold: true, currencyCols: [6, 7, 8] });
  }
  ws.autoFilter = { from: { row: 4, column: 1 }, to: { row: Math.max(r - 1, 4), column: 10 } };
  autoFitColumns(ws, 12, 46);
}

export function appendActivitiesSheet(wb: any, teams: AccountingTeamReport[]): void {
  const ws = wb.addWorksheet('Actividades', { views: [{ state: 'frozen', ySplit: 4 }] });
  addSheetBanner(ws, 'LISTADO DETALLADO DE ACTIVIDADES', 'Origen: Actividades válidas registradas en los planes PDM. Fórmula: Costo unitario × Veces al año.', 12);
  ws.addRow([]);
  const hdr = ws.addRow(['Equipo', 'Líder', 'Territorio', 'Pilar', '# Obj', 'Objetivo', '#', 'Actividad', 'Responsable', 'Estado', 'Costo Presupuestado (COP)', 'Origen / Regla de Cálculo']);
  styleTableHeader(hdr, XLS_COLORS.charcoal);

  let r = 5;
  for (const t of teams) {
    for (const o of t.objectives) {
      for (const a of o.activities) {
        const row = ws.addRow([
          t.teamName, t.leader, t.territory, o.pillarName, o.objectiveNumber, o.title,
          a.itemNumber, a.description, a.responsible, a.state, a.budgetedCost, 'Unitario × Veces/año (o Total)',
        ]);
        styleBoxRow(row, { bg: r % 2 === 0 ? XLS_COLORS.cream : XLS_COLORS.white, currencyCols: [11] });
        r++;
      }
    }
  }
  if (r > 5) {
    const tot = ws.addRow(['TOTAL ACTIVIDADES', '', '', '', '', '', '', '', '', '', { formula: `SUM(K5:K${r - 1})` }, 'Suma total de actividades válidas']);
    styleBoxRow(tot, { bg: XLS_COLORS.amberSoft, bold: true, currencyCols: [11] });
  }
  ws.autoFilter = { from: { row: 4, column: 1 }, to: { row: Math.max(r - 1, 4), column: 12 } };
  autoFitColumns(ws, 12, 46);
}

export function appendObservationsSheet(wb: any, observations: AccountingObservationRow[]): void {
  const ws = wb.addWorksheet('Observaciones_Cuadre', { views: [{ state: 'frozen', ySplit: 4 }] });
  addSheetBanner(ws, 'OBSERVACIONES DE CUADRE Y AUDITORÍA', 'Origen: Diferencias entre techo asignado, costo distribuido, actividades en $0 e ítems omitidos.', 4);
  ws.addRow([]);
  const hdr = ws.addRow(['Equipo', 'Categoría', 'Detalle y Origen del Hallazgo', 'Diferencia (COP)']);
  styleTableHeader(hdr, XLS_COLORS.crimson);

  let r = 5;
  const list = observations.length > 0 ? observations : [{ teamName: 'Todos los equipos', category: 'Conciliación', detail: 'Sin descuadres ni registros inválidos detectados.', difference: 0 }];
  for (const obs of list) {
    const row = ws.addRow([obs.teamName, obs.category, obs.detail, obs.difference]);
    styleBoxRow(row, { bg: obs.difference === 0 ? XLS_COLORS.emeraldBg : XLS_COLORS.roseBg, currencyCols: [4] });
    r++;
  }
  ws.autoFilter = { from: { row: 4, column: 1 }, to: { row: r - 1, column: 4 } };
  autoFitColumns(ws, 16, 60);
}
