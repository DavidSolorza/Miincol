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
  const membersList = team.members?.length
    ? team.members.map((m: any) => (typeof m === 'string' ? m : m?.fullName || m?.name || '')).filter(Boolean).join(' • ') || 'No registrados'
    : 'No registrados';

  const headerRow: any = {
    stack: [
      logoDataUrl
        ? { image: logoDataUrl, width: 120, margin: [0, 0, 0, 10] }
        : { text: 'MISINCOL', style: 'docTitle', color: PDF_COLORS.primary, margin: [0, 0, 0, 10] },
      { text: `REPORTE PRESUPUESTAL — ${team.name.toUpperCase()}`, style: 'docTitle' },
    ],
    margin: [0, 0, 0, 10],
  };

  const divider = {
    canvas: [{ type: 'line', x1: 0, y1: 0, x2: 540, y2: 0, lineWidth: 1.5, lineColor: PDF_COLORS.primary }],
    margin: [0, 0, 0, 10],
  };

  const metaAndBudgetCard = {
    table: {
      widths: ['34%', '33%', '33%'],
      body: [
        [
          { stack: [{ text: 'LÍDER DE EQUIPO', style: 'label' }, { text: info.teamData.teamLeader || team.leader || 'No registrado', style: 'value' }] },
          { stack: [{ text: 'TERRITORIO / REGIÓN', style: 'label' }, { text: info.teamData.territory || team.region || 'No registrado', style: 'value' }] },
          { stack: [{ text: 'FECHA DE EMISIÓN', style: 'label' }, { text: ctx.generatedAt, style: 'value' }] },
        ],
        [
          { colSpan: 2, stack: [{ text: 'INTEGRANTES DEL EQUIPO', style: 'label' }, { text: membersList, style: 'tableCell', margin: [0, 2, 0, 0] }] },
          {},
          {
            fillColor: PDF_COLORS.dark,
            stack: [
              { text: 'PRESUPUESTO TOTAL DEL MINISTERIO', fontSize: 7.5, bold: true, color: '#E7E5E4' },
              { text: formatCurrencyCOP(ctx.totalBudget), fontSize: 13, bold: true, color: PDF_COLORS.accent, margin: [0, 2, 0, 0] },
            ],
          },
        ],
      ],
    },
    layout: LIGHT_TABLE_LAYOUT,
    margin: [0, 0, 0, 12],
  };

  return [headerRow, divider, metaAndBudgetCard];
}
