import type { PhasePlan } from '../../../plans/domain/plan.types';
import { formatCurrencyCOP } from '../../../../shared/utils/formatters';
import { PDF_COLORS, LIGHT_TABLE_LAYOUT } from './pdfmake-styles.helper';

function isTestPlaceholder(text: string): boolean {
  const clean = String(text || '').trim().toLowerCase();
  if (!clean) return true;
  if (/^(.)\1{2,}$/.test(clean)) return true;
  return /^(sdsdsd|dcsdcsd|asdf+|qwer+|test\d*)$/i.test(clean);
}

export function buildPdfPillarsSection(allPlans: Record<string, PhasePlan>): any[] {
  const plans = Object.values(allPlans || {});
  const blocks: any[] = [];

  if (!plans.length) {
    blocks.push({ text: 'No hay objetivos ni actividades registradas para este equipo.', style: 'smallMuted' });
    return blocks;
  }

  for (const plan of plans) {
    if (!plan.objectives?.length) continue;

    blocks.push({
      text: `PILAR: ${plan.phaseName.toUpperCase()}`,
      fontSize: 8.5,
      bold: true,
      color: PDF_COLORS.muted,
      margin: [0, 8, 0, 2],
    });

    for (const obj of plan.objectives) {
      const validActivities = (obj.activities || []).filter((a) => !isTestPlaceholder(a.description));
      const objBudget = validActivities.reduce((s, a) => s + Number(a.totalBudget || 0), 0);

      blocks.push({
        table: {
          widths: ['*', 'auto'],
          body: [[
            {
              text: `Objetivo ${obj.number}: ${obj.title}`,
              fontSize: 9.5,
              bold: false,
              color: '#9E3B33',
              fillColor: PDF_COLORS.surface,
            },
            {
              text: `Costo distribuido: ${formatCurrencyCOP(objBudget)}`,
              fontSize: 9,
              bold: true,
              color: PDF_COLORS.dark,
              fillColor: PDF_COLORS.surface,
              alignment: 'right',
            },
          ]],
        },
        layout: LIGHT_TABLE_LAYOUT,
        margin: [0, 6, 0, 3],
      });

      if (!validActivities.length) {
        blocks.push({ text: 'Sin actividades registradas en este objetivo.', style: 'smallMuted', margin: [6, 2, 0, 6] });
        continue;
      }

      const rows = validActivities.map((act, idx) => [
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
