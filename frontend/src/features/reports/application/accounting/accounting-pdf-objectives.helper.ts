import { formatCurrencyCOP } from '../../../../shared/utils/formatters';
import { PDF_COLORS } from '../pdfmake/pdfmake-styles.helper';
import type { AccountingObjectiveBlock } from './accounting-report.types';

export function buildAccountingObjectivesPdfContent(objectives: AccountingObjectiveBlock[]): any[] {
  const blocks: any[] = [];
  for (const obj of objectives) {
    blocks.push({
      unbreakable: true,
      margin: [0, 8, 0, 3],
      columns: [
        {
          width: '*',
          text: [
            { text: `${obj.pillarName}  •  `, bold: true, color: PDF_COLORS.dark, fontSize: 8.5 },
            { text: `Objetivo ${obj.objectiveNumber}: ${obj.title}`, bold: false, color: PDF_COLORS.primary, fontSize: 9.5 },
          ],
        },
        { width: 'auto', text: `Distribuido: ${formatCurrencyCOP(obj.distributedCost)}`, bold: true, fontSize: 8.5, color: PDF_COLORS.dark, alignment: 'right' },
      ],
    });

    if (obj.activities.length === 0) {
      blocks.push({ text: 'Sin actividades válidas registradas en este objetivo.', fontSize: 8, italics: true, color: PDF_COLORS.muted, margin: [8, 0, 0, 6] });
      continue;
    }

    const body: any[] = [
      [
        { text: '#', style: 'tableHeader', alignment: 'center' },
        { text: 'Actividad Presupuestada', style: 'tableHeader' },
        { text: 'Costo Presupuestado', style: 'tableHeader', alignment: 'right' },
      ],
      ...obj.activities.map((a) => [
        { text: String(a.itemNumber), fontSize: 8, alignment: 'center', color: PDF_COLORS.muted },
        { text: a.description, fontSize: 8, color: PDF_COLORS.dark },
        { text: formatCurrencyCOP(a.budgetedCost), fontSize: 8, bold: true, alignment: 'right', color: PDF_COLORS.dark },
      ]),
      [
        { text: '', border: [false, true, false, false] },
        { text: 'Subtotal objetivo', fontSize: 8, bold: true, alignment: 'right', color: PDF_COLORS.muted, border: [false, true, false, false] },
        { text: formatCurrencyCOP(obj.activitiesSum), fontSize: 8.5, bold: true, alignment: 'right', color: PDF_COLORS.primary, border: [false, true, false, false] },
      ],
    ];

    blocks.push({
      margin: [0, 0, 0, 6],
      table: { headerRows: 1, widths: [24, '*', 95], body },
      layout: { hLineWidth: () => 0.4, vLineWidth: () => 0, hLineColor: () => PDF_COLORS.border, paddingTop: () => 4, paddingBottom: () => 4 },
    });
  }
  return blocks;
}
