import type { PhasePlan } from '../../../plans/domain/plan.types';
import { formatCurrencyCOP } from '../../../../shared/utils/formatters';
import { PDF_COLORS, LIGHT_TABLE_LAYOUT } from './pdfmake-styles.helper';

export function buildPdfPillarsSection(allPlans: Record<string, PhasePlan>): any[] {
  const plans = Object.values(allPlans || {});
  const blocks: any[] = [];

  if (!plans.length) {
    blocks.push({ text: 'No hay objetivos ni actividades registradas para este equipo.', style: 'smallMuted' });
    return blocks;
  }

  for (const plan of plans) {
    if (!plan.objectives?.length) continue;

    for (const obj of plan.objectives) {
      const objBudget = (obj.activities || []).reduce((s, a) => s + Number(a.totalBudget || 0), 0);

      blocks.push({
        table: {
          widths: ['*', 'auto'],
          body: [[
            {
              text: `Objetivo ${obj.number}: ${obj.title}`,
              fontSize: 9.5,
              bold: true,
              color: PDF_COLORS.dark,
              fillColor: PDF_COLORS.surface,
            },
            {
              text: `Costo distribuido: ${formatCurrencyCOP(objBudget)}`,
              fontSize: 9.5,
              bold: true,
              color: PDF_COLORS.primary,
              fillColor: PDF_COLORS.surface,
              alignment: 'right',
            },
          ]],
        },
        layout: LIGHT_TABLE_LAYOUT,
        margin: [0, 6, 0, 3],
      });

      if (!obj.activities?.length) {
        blocks.push({ text: 'Sin actividades registradas en este objetivo.', style: 'smallMuted', margin: [6, 2, 0, 6] });
        continue;
      }

      const rows = obj.activities.map((act, idx) => [
        { text: String(idx + 1), style: 'tableCell', alignment: 'center' },
        { text: act.description || 'Actividad', style: 'tableCell' },
        { text: formatCurrencyCOP(Number(act.totalBudget || 0)), style: 'tableCell', bold: true, alignment: 'right' },
      ]);

      blocks.push({
        table: {
          headerRows: 1,
          widths: [24, '*', 95],
          body: [
            [
              { text: '#', style: 'tableHeader', alignment: 'center' },
              { text: 'Actividad', style: 'tableHeader' },
              { text: 'Costo presupuestado', style: 'tableHeader', alignment: 'right' },
            ],
            ...rows,
          ],
        },
        layout: LIGHT_TABLE_LAYOUT,
        margin: [0, 0, 0, 8],
      });
    }
  }

  return blocks;
}
