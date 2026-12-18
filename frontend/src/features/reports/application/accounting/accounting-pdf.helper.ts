import { formatCurrencyCOP } from '../../../../shared/utils/formatters';
import { getPdfMakeInstance, loadMisincolLogoDataUrl } from '../pdfmake/pdfmake-loader.helper';
import { PDF_COLORS, PDF_STYLES } from '../pdfmake/pdfmake-styles.helper';
import type { AccountingGeneralReport, AccountingTeamReport } from './accounting-report.types';
import { buildAccountingObjectivesPdfContent } from './accounting-pdf-objectives.helper';

export async function generateTeamAccountingPdf(report: AccountingTeamReport, mode: 'open' | 'download'): Promise<void> {
  const [pdfMake, logo] = await Promise.all([getPdfMakeInstance(), loadMisincolLogoDataUrl()]);
  const membersText = report.members.length > 0 ? report.members.join(', ') : 'No registrados en el reporte';
  const diffText = report.differenceAssignedVsActivities === 0 ? 'Cuadrado ($ 0)' : `Diferencia: ${formatCurrencyCOP(report.differenceAssignedVsActivities)}`;

  const doc: any = {
    pageSize: 'LETTER', pageMargins: [36, 36, 36, 46], styles: PDF_STYLES, defaultStyle: { fontSize: 9, color: PDF_COLORS.dark },
    footer: (p: number, total: number) => ({
      margin: [36, 12, 36, 0],
      columns: [
        { text: `MISINCOL • ${report.teamName} • Informe Contable por Equipo`, fontSize: 7.5, color: PDF_COLORS.muted },
        { text: `Página ${p} de ${total}`, fontSize: 7.5, color: PDF_COLORS.muted, alignment: 'right' },
      ],
    }),
    content: [
      {
        columns: [
          { width: '*', stack: [...(logo ? [{ image: logo, width: 105, margin: [0, 0, 0, 6] }] : []), { text: `INFORME CONTABLE — ${report.teamName.toUpperCase()}`, style: 'title' }, { text: `Líder: ${report.leader}  |  Territorio: ${report.territory}  |  Corte: ${report.issuedAt}`, style: 'meta' }, { text: `Integrantes: ${membersText}`, fontSize: 8, color: PDF_COLORS.muted, margin: [0, 2, 0, 0] }] },
          { width: 'auto', stack: [{ text: 'PRESUPUESTO TOTAL', fontSize: 7.5, bold: true, color: PDF_COLORS.muted, alignment: 'right' }, { text: formatCurrencyCOP(report.assignedBudget), fontSize: 15, bold: true, color: PDF_COLORS.primary, alignment: 'right' }, { text: `Estado: ${report.reviewState}`, fontSize: 8, bold: true, alignment: 'right', color: PDF_COLORS.dark }] },
        ],
        margin: [0, 0, 0, 10],
      },
      {
        table: {
          widths: ['*', '*', '*', '*'],
          body: [[
            { text: `Asignado:\n${formatCurrencyCOP(report.assignedBudget)}`, fontSize: 8, bold: true, fillColor: PDF_COLORS.surface },
            { text: `Distribuido Obj.:\n${formatCurrencyCOP(report.distributedObjectivesSum)}`, fontSize: 8, bold: true, fillColor: PDF_COLORS.surface },
            { text: `Suma Actividades:\n${formatCurrencyCOP(report.activitiesSum)}`, fontSize: 8, bold: true, fillColor: PDF_COLORS.surface },
            { text: `Conciliación:\n${diffText}`, fontSize: 8, bold: true, fillColor: PDF_COLORS.surface, color: report.differenceAssignedVsActivities === 0 ? PDF_COLORS.success : PDF_COLORS.primary },
          ]],
        },
        layout: { hLineColor: () => PDF_COLORS.border, vLineColor: () => PDF_COLORS.border, paddingTop: () => 5, paddingBottom: () => 5 },
        margin: [0, 0, 0, 10],
      },
      ...buildAccountingObjectivesPdfContent(report.objectives),
      {
        margin: [0, 10, 0, 0],
        text: `Resumen: ${report.validObjectivesCount} objetivo(s) y ${report.validActivitiesCount} actividad(es) válida(s).` + (report.omittedItemsCount > 0 ? ` Nota: se omitieron ${report.omittedItemsCount} registro(s) inválido(s) o huérfano(s).` : ''),
        fontSize: 8, color: PDF_COLORS.muted,
      },
    ],
  };

  const pdfDoc = pdfMake.createPdf(doc);
  if (mode === 'open') pdfDoc.open(); else pdfDoc.download(`Informe_Contable_${report.teamName.replace(/\s+/g, '_')}.pdf`);
}

export async function generateGeneralAccountingPdf(report: AccountingGeneralReport, mode: 'open' | 'download'): Promise<void> {
  const [pdfMake, logo] = await Promise.all([getPdfMakeInstance(), loadMisincolLogoDataUrl()]);
  const teamRows = report.teams.map((t) => [
    { text: t.teamName, fontSize: 7.5, bold: true }, { text: t.leader, fontSize: 7.5 },
    { text: String(t.validObjectivesCount), fontSize: 7.5, alignment: 'center' },
    { text: String(t.validActivitiesCount), fontSize: 7.5, alignment: 'center' },
    { text: formatCurrencyCOP(t.assignedBudget), fontSize: 7.5, alignment: 'right' },
    { text: formatCurrencyCOP(t.activitiesSum), fontSize: 7.5, alignment: 'right' },
    { text: formatCurrencyCOP(t.differenceAssignedVsActivities), fontSize: 7.5, alignment: 'right', color: t.differenceAssignedVsActivities === 0 ? PDF_COLORS.success : PDF_COLORS.primary },
    { text: t.reviewState, fontSize: 7.5, alignment: 'center' },
  ]);

  const doc: any = {
    pageSize: 'LETTER', pageMargins: [32, 34, 32, 44], styles: PDF_STYLES, defaultStyle: { fontSize: 8.5, color: PDF_COLORS.dark },
    footer: (p: number, total: number) => ({
      margin: [32, 10, 32, 0],
      columns: [
        { text: `MISINCOL • Informe Contable General (${report.periodLabel})`, fontSize: 7.5, color: PDF_COLORS.muted },
        { text: `Página ${p} de ${total}`, fontSize: 7.5, color: PDF_COLORS.muted, alignment: 'right' },
      ],
    }),
    content: [
      ...(logo ? [{ image: logo, width: 100, margin: [0, 0, 0, 6] }] : []),
      { text: report.title, style: 'title' },
      { text: `Corte: ${report.generatedAt}  |  ${report.periodLabel}  |  Moneda: ${report.currency}  |  Estado: ${report.overallStatus}`, style: 'meta', margin: [0, 0, 0, 8] },
      {
        table: {
          widths: ['*', '*', '*', '*'],
          body: [[
            { text: `Presupuesto Consolidado\n${formatCurrencyCOP(report.totalConsolidatedBudget)}`, fontSize: 8, bold: true, fillColor: PDF_COLORS.surface },
            { text: `Equipos Activos\n${report.includedTeamsCount} (${report.emptyTeamsCount} sin datos)`, fontSize: 8, bold: true, fillColor: PDF_COLORS.surface },
            { text: `Volumen Total\n${report.totalObjectivesCount} Obj / ${report.totalActivitiesCount} Act`, fontSize: 8, bold: true, fillColor: PDF_COLORS.surface },
            { text: `Diferencia Global\n${formatCurrencyCOP(report.totalDifference)}`, fontSize: 8, bold: true, fillColor: PDF_COLORS.surface, color: report.totalDifference === 0 ? PDF_COLORS.success : PDF_COLORS.primary },
          ]],
        },
        margin: [0, 0, 0, 10],
      },
      {
        table: {
          headerRows: 1, widths: ['*', 75, 28, 28, 68, 68, 58, 58],
          body: [[
            { text: 'Equipo', style: 'tableHeader' }, { text: 'Líder', style: 'tableHeader' },
            { text: 'Obj', style: 'tableHeader', alignment: 'center' }, { text: 'Act', style: 'tableHeader', alignment: 'center' },
            { text: 'Asignado', style: 'tableHeader', alignment: 'right' }, { text: 'Actividades', style: 'tableHeader', alignment: 'right' },
            { text: 'Diferencia', style: 'tableHeader', alignment: 'right' }, { text: 'Estado', style: 'tableHeader', alignment: 'center' },
          ], ...teamRows],
        },
        layout: { hLineWidth: () => 0.4, vLineWidth: () => 0, hLineColor: () => PDF_COLORS.border, paddingTop: () => 4, paddingBottom: () => 4 },
        margin: [0, 0, 0, 10],
      },
      ...report.teams.flatMap((t) => t.objectives.length === 0 ? [] : [
        { text: `${t.teamName} — ${t.leader} (${formatCurrencyCOP(t.assignedBudget)})`, bold: true, fontSize: 9.5, color: PDF_COLORS.dark, margin: [0, 8, 0, 2] },
        ...buildAccountingObjectivesPdfContent(t.objectives),
      ]),
      {
        margin: [0, 10, 0, 0],
        text: `Totales Generales: ${formatCurrencyCOP(report.totalActivitiesSum)} en ${report.totalActivitiesCount} actividad(es).` + (report.totalOmittedItems > 0 ? ` Se excluyeron ${report.totalOmittedItems} ítem(s) inválido(s) o de prueba.` : ''),
        fontSize: 8, color: PDF_COLORS.muted,
      },
    ],
  };

  const pdfDoc = pdfMake.createPdf(doc);
  if (mode === 'open') pdfDoc.open(); else pdfDoc.download(`Informe_Contable_General_MISINCOL.pdf`);
}
