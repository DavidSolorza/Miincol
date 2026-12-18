import type { MissionaryTeam } from '../../../auth/domain/auth.types';
import type { TeamGeneralInfo } from '../../../general-info/domain/general-info.types';
import { formatCurrencyCOP } from '../../../../shared/utils/formatters';
import { PDF_COLORS, LIGHT_TABLE_LAYOUT } from './pdfmake-styles.helper';

export interface PdfTeamHeaderContext {
  team: MissionaryTeam;
  info: TeamGeneralInfo;
  totalBudget: number;
  executedBudget: number;
  totalActivities: number;
  completedActivities: number;
  inProgressActivities: number;
  logoDataUrl: string | null;
  generatedAt: string;
}

export function buildPdfHeaderAndTeamSections(ctx: PdfTeamHeaderContext): any[] {
  const { team, info, logoDataUrl } = ctx;

  const headerRow: any = {
    stack: [
      logoDataUrl
        ? { image: logoDataUrl, width: 115, margin: [0, 0, 0, 8] }
        : { text: 'MISINCOL', style: 'docTitle', color: PDF_COLORS.primary, margin: [0, 0, 0, 8] },
      { text: `REPORTE PRESUPUESTAL — ${team.name.toUpperCase()}`, style: 'docTitle' },
      {
        text: `Líder: ${info.teamData.teamLeader || team.leader || '—'}  |  Territorio: ${info.teamData.territory || team.region || '—'}  |  Emitido: ${ctx.generatedAt}`,
        style: 'smallMuted',
        margin: [0, 3, 0, 0],
      },
    ],
    margin: [0, 0, 0, 8],
  };

  const divider = {
    canvas: [{ type: 'line', x1: 0, y1: 0, x2: 515, y2: 0, lineWidth: 1.5, lineColor: PDF_COLORS.primary }],
    margin: [0, 0, 0, 10],
  };

  const budgetBanner = {
    table: {
      widths: ['*'],
      body: [[
        {
          fillColor: PDF_COLORS.dark,
          columns: [
            { text: 'PRESUPUESTO TOTAL DEL MINISTERIO / EQUIPO', fontSize: 9, bold: true, color: '#E7E5E4', margin: [4, 4, 0, 4] },
            { text: formatCurrencyCOP(ctx.totalBudget), fontSize: 13, bold: true, color: PDF_COLORS.accent, alignment: 'right', margin: [0, 2, 4, 2] },
          ],
        },
      ]],
    },
    layout: LIGHT_TABLE_LAYOUT,
    margin: [0, 0, 0, 12],
  };

  return [headerRow, divider, budgetBanner];
}
