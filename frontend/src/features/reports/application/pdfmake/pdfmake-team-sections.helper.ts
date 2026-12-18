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
  const membersList = info.teamData.members?.length
    ? info.teamData.members.map((m) => `${m.name} (${m.role || 'Misionero'})`).join(' • ')
    : (team.members?.length ? team.members.join(' • ') : team.leader);
  const progress = ctx.totalActivities > 0 ? Math.round((ctx.completedActivities / ctx.totalActivities) * 100) : 0;

  const headerRow: any = {
    columns: [
      logoDataUrl
        ? { image: logoDataUrl, width: 95, margin: [0, 0, 10, 0] }
        : { text: 'MISINCOL', style: 'docTitle', color: PDF_COLORS.primary, width: 95 },
      {
        stack: [
          { text: 'INFORME INTEGRAL DEL EQUIPO MINISTERIAL', style: 'docTitle' },
          { text: 'Misiones Indígenas en Colombia • Plan de Desarrollo Ministerial (PDM)', style: 'docSubtitle' },
          { text: `Misión: ${team.name}  |  Año Ministerial: ${info.teamData.year || 2026}  |  Emitido: ${ctx.generatedAt}`, style: 'smallMuted', margin: [0, 3, 0, 0] },
        ],
      },
    ],
    margin: [0, 0, 0, 8],
  };

  const divider = { canvas: [{ type: 'line', x1: 0, y1: 0, x2: 515, y2: 0, lineWidth: 1.5, lineColor: PDF_COLORS.primary }], margin: [0, 0, 0, 8] };

  const teamInfoTable = {
    table: {
      widths: ['25%', '25%', '25%', '25%'],
      body: [
        [
          { stack: [{ text: 'EQUIPO / MISIÓN', style: 'label' }, { text: team.name || '—', style: 'value' }] },
          { stack: [{ text: 'ETNIA / PUEBLO', style: 'label' }, { text: team.ethnicity || '—', style: 'value' }] },
          { stack: [{ text: 'TERRITORIO / REGIÓN', style: 'label' }, { text: info.teamData.territory || team.region || '—', style: 'value' }] },
          { stack: [{ text: 'POBLACIÓN ÉTNICA', style: 'label' }, { text: info.teamData.population || '0', style: 'value' }] },
        ],
        [
          { stack: [{ text: 'LÍDER DE EQUIPO', style: 'label' }, { text: info.teamData.teamLeader || team.leader || '—', style: 'value' }] },
          { stack: [{ text: 'CORREO INSTITUCIONAL', style: 'label' }, { text: info.teamData.leaderEmail || '—', style: 'value' }] },
          { stack: [{ text: 'CONGREGACIONES EVANG.', style: 'label' }, { text: String(info.teamData.evangelicalCongregationsCount ?? 0), style: 'value' }] },
          { stack: [{ text: 'CREYENTES EVANG.', style: 'label' }, { text: String(info.teamData.evangelicalBelieversCount ?? 0), style: 'value' }] },
        ],
        [
          { colSpan: 4, stack: [{ text: `INTEGRANTES DEL EQUIPO (${info.teamData.members?.length || team.members?.length || 1})`, style: 'label' }, { text: membersList, style: 'tableCell', margin: [0, 2, 0, 0] }] },
          {}, {}, {},
        ],
      ],
    },
    layout: LIGHT_TABLE_LAYOUT,
    fillColor: PDF_COLORS.surface,
    margin: [0, 0, 0, 8],
  };

  const kpiTable = {
    table: {
      widths: ['34%', '22%', '22%', '22%'],
      body: [[
        { fillColor: PDF_COLORS.dark, stack: [{ text: 'PRESUPUESTO TOTAL DEL EQUIPO', fontSize: 7.5, bold: true, color: '#D6D3D1' }, { text: formatCurrencyCOP(ctx.totalBudget), fontSize: 13, bold: true, color: PDF_COLORS.accent }] },
        { stack: [{ text: 'EJECUTADO', style: 'label' }, { text: formatCurrencyCOP(ctx.executedBudget), style: 'kpiValue' }] },
        { stack: [{ text: 'AVANCE GLOBAL', style: 'label' }, { text: `${progress}%`, style: 'kpiValue', color: PDF_COLORS.success }] },
        { stack: [{ text: 'ACTIVIDADES', style: 'label' }, { text: `${ctx.completedActivities}/${ctx.totalActivities} listas`, style: 'kpiValue' }, { text: `${ctx.inProgressActivities} en curso`, style: 'smallMuted' }] },
      ]],
    },
    layout: LIGHT_TABLE_LAYOUT,
    margin: [0, 0, 0, 6],
  };

  const f = info.fieldMetrics;
  const c = info.churchDevelopment;
  const fieldTable = {
    table: {
      widths: ['25%', '25%', '25%', '25%'],
      body: [
        [
          { text: 'Contactados 1ra vez', style: 'label' }, { text: 'Oyeron Evangelio', style: 'label' },
          { text: 'Nuevos Creyentes', style: 'label' }, { text: 'Bautizados', style: 'label' },
        ],
        [
          { text: String(f.firstTimeContactedCount || 0), style: 'value' }, { text: String(f.heardGospelCount || 0), style: 'value' },
          { text: String(f.newBelieversCount || 0), style: 'value' }, { text: String(f.baptizedCount || 0), style: 'value' },
        ],
        [
          { text: 'Estudios Bíblicos', style: 'label' }, { text: 'Mentoreo Personal', style: 'label' },
          { text: 'Grupos Nuevos', style: 'label' }, { text: 'Iglesias Finales', style: 'label' },
        ],
        [
          { text: String(f.regularBibleStudyParticipantsCount || 0), style: 'value' }, { text: String(f.personalMentorshipCount || 0), style: 'value' },
          { text: String(f.newGroupsMeetingInYearCount || 0), style: 'value' }, { text: String(c.finalChurchesCount || 0), style: 'value' },
        ],
      ],
    },
    layout: LIGHT_TABLE_LAYOUT,
    margin: [0, 0, 0, 8],
  };

  return [
    headerRow, divider,
    { text: '1. FICHA DEL EQUIPO Y CONFORMACIÓN', style: 'sectionTitle' }, teamInfoTable,
    { text: '2. RESUMEN PRESUPUESTAL Y AVANCE OPERATIVO', style: 'sectionTitle' }, kpiTable,
    { text: '3. DIAGNÓSTICO Y MÉTRICAS DE CAMPO', style: 'sectionTitle' }, fieldTable,
  ];
}
