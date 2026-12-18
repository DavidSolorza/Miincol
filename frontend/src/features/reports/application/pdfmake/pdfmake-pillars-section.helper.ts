import type { PhasePlan } from '../../../plans/domain/plan.types';
import { formatCurrencyCOP } from '../../../../shared/utils/formatters';
import { PDF_COLORS, LIGHT_TABLE_LAYOUT } from './pdfmake-styles.helper';

export function buildPdfPillarsSection(allPlans: Record<string, PhasePlan>): any[] {
  const plans = Object.values(allPlans || {});
  const blocks: any[] = [{ text: '4. PLANES, PILARES, OBJETIVOS Y ACTIVIDADES', style: 'sectionTitle' }];

  if (!plans.length) {
    blocks.push({ text: 'No hay pilares registrados para este equipo.', style: 'smallMuted' });
    return blocks;
  }

  for (const plan of plans) {
    const pillarBudget = (plan.objectives || []).reduce(
      (sum, obj) => sum + (obj.activities || []).reduce((s, a) => s + Number(a.totalBudget || 0), 0),
      0
    );

    blocks.push({
      table: {
        widths: ['*', 'auto'],
        body: [[
          { text: `PILAR: ${plan.phaseName.toUpperCase()}`, style: 'pillarTitle', fillColor: PDF_COLORS.primary },
          { text: `Presupuesto Pilar: ${formatCurrencyCOP(pillarBudget)}`, style: 'pillarTitle', fillColor: PDF_COLORS.primary, alignment: 'right' },
        ]],
      },
      layout: 'noBorders',
      margin: [0, 8, 0, 4],
    });

    if (!plan.objectives?.length) {
      blocks.push({ text: 'Sin objetivos registrados en este pilar.', style: 'smallMuted', margin: [0, 0, 0, 6] });
      continue;
    }

    for (const obj of plan.objectives) {
      const objBudget = (obj.activities || []).reduce((s, a) => s + Number(a.totalBudget || 0), 0);
      blocks.push({
        stack: [
          {
            columns: [
              { text: `Objetivo ${obj.number}: ${obj.title}`, style: 'objectiveTitle', width: '*' },
              { text: `Costo distribuido: ${formatCurrencyCOP(objBudget)}`, style: 'value', color: PDF_COLORS.primary, width: 'auto', alignment: 'right' },
            ],
          },
          ...(obj.description ? [{ text: obj.description, style: 'objectiveDesc' }] : []),
        ],
        margin: [0, 4, 0, 3],
      });

      if (!obj.activities?.length) {
        blocks.push({ text: 'Sin actividades registradas en este objetivo.', style: 'smallMuted', margin: [8, 0, 0, 6] });
        continue;
      }

      const rows = obj.activities.map((act, idx) => [
        { text: String(idx + 1), style: 'tableCell', alignment: 'center' },
        { text: act.description || 'Actividad', style: 'tableCell' },
        { text: act.responsible || 'Equipo', style: 'tableCell' },
        { text: `${act.frequency || 1}x`, style: 'tableCell', alignment: 'center' },
        { text: act.state || 'Pendiente', style: 'tableCell', alignment: 'center' },
        { text: formatCurrencyCOP(Number(act.totalBudget || 0)), style: 'tableCell', bold: true, alignment: 'right' },
      ]);

      blocks.push({
        table: {
          headerRows: 1,
          widths: [20, '*', 85, 36, 62, 72],
          body: [
            [
              { text: '#', style: 'tableHeader', alignment: 'center' },
              { text: 'Actividad', style: 'tableHeader' },
              { text: 'Responsable', style: 'tableHeader' },
              { text: 'Frec.', style: 'tableHeader', alignment: 'center' },
              { text: 'Estado', style: 'tableHeader', alignment: 'center' },
              { text: 'Costo Presup.', style: 'tableHeader', alignment: 'right' },
            ],
            ...rows,
          ],
        },
        layout: LIGHT_TABLE_LAYOUT,
        margin: [0, 0, 0, 6],
      });
    }
  }
  return blocks;
}
