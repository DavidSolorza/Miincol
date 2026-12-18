import type { Activity, PhasePlan } from '../../../plans/domain/plan.types';
import { formatCurrencyCOP } from '../../../../shared/utils/formatters';
import { PDF_COLORS, LIGHT_TABLE_LAYOUT } from './pdfmake-styles.helper';

export function isValidPdfActivity(act: Partial<Activity>): boolean {
  const clean = String(act?.description || '').trim().toLowerCase();
  if (!clean) return false;
  if (/^(.)\1{2,}$/.test(clean)) return false;
  return !/^(sdsdsd|dcsdcsd|asdf+|qwer+|test\d*)$/i.test(clean);
}

export function getEffectiveActivityBudget(act: Partial<Activity>): number {
  const u = Number(act?.unitBudget) || 0;
  const t = Number(act?.timesPerYear) || 1;
  return u > 0 ? u * t : (Number(act?.totalBudget) || 0);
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
      text: `Pilar: ${plan.phaseName}`,
      fontSize: 10.5,
      bold: true,
      color: '#000000',
      margin: [0, 10, 0, 4],
    });

    for (const obj of plan.objectives) {
      const validActivities = (obj.activities || []).filter((a) => isValidPdfActivity(a));
      const objBudget = validActivities.reduce((s, a) => s + getEffectiveActivityBudget(a), 0);

      const objHeader = {
        table: {
          widths: ['*', 'auto'],
          body: [[
            { text: `Objetivo ${obj.number}: ${obj.title}`, fontSize: 9.5, bold: false, color: '#9E3B33', fillColor: PDF_COLORS.surface },
            { text: `Costo distribuido: ${formatCurrencyCOP(objBudget)}`, fontSize: 9, bold: true, color: PDF_COLORS.dark, fillColor: PDF_COLORS.surface, alignment: 'right' },
          ]],
        },
        layout: LIGHT_TABLE_LAYOUT,
        margin: [14, 4, 0, 3],
      };

      if (!validActivities.length) {
        blocks.push({
          stack: [
            objHeader,
            { text: 'Sin actividades registradas en este objetivo.', style: 'smallMuted', margin: [26, 2, 0, 6] },
          ],
          unbreakable: true,
        });
        continue;
      }

      const rows = validActivities.map((act, idx) => [
        { text: String(idx + 1), style: 'tableCell', alignment: 'center' },
        { text: String(act.description || '').trim(), style: 'tableCell' },
        { text: formatCurrencyCOP(getEffectiveActivityBudget(act)), style: 'tableCell', bold: true, alignment: 'right' },
      ]);

      const activitiesTable = {
        table: {
          headerRows: 1,
          dontBreakRows: true,
          widths: [26, '*', 95],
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
        margin: [26, 0, 0, 8],
      };

      blocks.push({ stack: [objHeader, activitiesTable], unbreakable: true });
    }
  }

  return blocks;
}
