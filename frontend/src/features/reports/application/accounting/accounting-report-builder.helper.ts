import type { MissionaryTeam } from '../../../auth/domain/auth.types';
import type { TeamSupervisionSummary } from '../../../admin/domain/admin.types';
import type { PhasePlan } from '../../../plans/domain/plan.types';
import { formatBogotaDate } from '../../../../shared/utils/bogota-time.helper';
import { getEffectiveActivityBudget, isValidPdfActivity } from '../pdfmake/pdfmake-pillars-section.helper';
import type {
  AccountingActivityRow, AccountingGeneralReport, AccountingObjectiveBlock,
  AccountingObservationRow, AccountingReconciliationStatus, AccountingTeamReport,
} from './accounting-report.types';

const PHASE_ORDER = ['investigacion', 'encarnacion', 'evangelizacion', 'entrenamiento', 'autocuidado'];

function getOrderedPlans(allPlans: Record<string, PhasePlan>): PhasePlan[] {
  const keys = Object.keys(allPlans || {});
  const ordered = PHASE_ORDER.filter((k) => Boolean(allPlans?.[k])).map((k) => allPlans[k]);
  const extras = keys.filter((k) => !PHASE_ORDER.includes(k)).map((k) => allPlans[k]);
  return [...ordered, ...extras].filter(Boolean);
}

export function buildAccountingTeamReport(
  team: MissionaryTeam | TeamSupervisionSummary,
  allPlans: Record<string, PhasePlan>,
  teamSummary?: TeamSupervisionSummary
): AccountingTeamReport {
  const plans = getOrderedPlans(allPlans);
  const objectives: AccountingObjectiveBlock[] = [];
  let omittedItemsCount = 0;
  let zeroCostActivitiesCount = 0;

  for (const plan of plans) {
    const pillarName = (plan.phaseName || plan.phaseId || 'Pilar').replace(/^\d+\.\s*/, '').trim();
    for (const obj of plan.objectives || []) {
      const title = String(obj.title || '').trim();
      if (!title) { omittedItemsCount++; continue; }
      const rawActs = obj.activities || [];
      const validActs = rawActs.filter((a) => isValidPdfActivity(a));
      omittedItemsCount += rawActs.length - validActs.length;

      const activities: AccountingActivityRow[] = validActs.map((a, idx) => {
        const cost = getEffectiveActivityBudget(a);
        if (cost <= 0) zeroCostActivitiesCount++;
        return {
          itemNumber: idx + 1,
          description: String(a.description || '').trim(),
          budgetedCost: cost,
          responsible: String(a.responsible || '').trim() || 'No registrado',
          state: String(a.state || 'Pendiente'),
        };
      });

      const activitiesSum = activities.reduce((s, a) => s + a.budgetedCost, 0);
      const distributedCost = activitiesSum;
      objectives.push({
        pillarName, objectiveNumber: obj.number, title, distributedCost,
        activitiesSum, difference: distributedCost - activitiesSum, activities,
      });
    }
  }

  const validActivitiesCount = objectives.reduce((s, o) => s + o.activities.length, 0);
  const distributedObjectivesSum = objectives.reduce((s, o) => s + o.distributedCost, 0);
  const activitiesSum = objectives.reduce((s, o) => s + o.activitiesSum, 0);
  const rawAssigned = Number(teamSummary?.totalBudget ?? (team as TeamSupervisionSummary)?.totalBudget ?? 0);
  const assignedBudget = rawAssigned > 0 ? rawAssigned : activitiesSum;
  const diffAssigned = assignedBudget - activitiesSum;
  const diffDistributed = distributedObjectivesSum - activitiesSum;

  let status: AccountingReconciliationStatus = 'CONCILIADO';
  let reviewState: 'Borrador' | 'Con observaciones' | 'Validado' = 'Validado';
  if (validActivitiesCount === 0) { status = 'BORRADOR'; reviewState = 'Borrador'; }
  else if (diffAssigned !== 0 || diffDistributed !== 0 || omittedItemsCount > 0) {
    status = 'CON_OBSERVACIONES'; reviewState = 'Con observaciones';
  }

  const members = Array.isArray(team.members) ? team.members.map((m) => String(m || '').trim()).filter(Boolean) : [];
  return {
    teamId: team.id, teamName: team.name, leader: team.leader || 'No registrado',
    territory: team.region || (team as TeamSupervisionSummary).department || 'No registrado',
    issuedAt: formatBogotaDate(new Date()), members, assignedBudget, distributedObjectivesSum,
    activitiesSum, differenceAssignedVsActivities: diffAssigned, differenceDistributedVsActivities: diffDistributed,
    status, reviewState, validObjectivesCount: objectives.length, validActivitiesCount,
    omittedItemsCount, zeroCostActivitiesCount, objectives,
  };
}

export function buildAccountingGeneralReport(
  teams: TeamSupervisionSummary[],
  plansByTeamId: Record<string, Record<string, PhasePlan>>,
  periodYear: number
): AccountingGeneralReport {
  const teamReports = teams.map((t) => buildAccountingTeamReport(t, plansByTeamId[t.id] || {}, t));
  const totalConsolidatedBudget = teamReports.reduce((s, t) => s + t.assignedBudget, 0);
  const totalDistributedSum = teamReports.reduce((s, t) => s + t.distributedObjectivesSum, 0);
  const totalActivitiesSum = teamReports.reduce((s, t) => s + t.activitiesSum, 0);
  const totalObjectivesCount = teamReports.reduce((s, t) => s + t.validObjectivesCount, 0);
  const totalActivitiesCount = teamReports.reduce((s, t) => s + t.validActivitiesCount, 0);
  const totalOmittedItems = teamReports.reduce((s, t) => s + t.omittedItemsCount, 0);
  const totalDifference = totalConsolidatedBudget - totalActivitiesSum;
  const emptyTeamsCount = teamReports.filter((t) => t.validActivitiesCount === 0).length;

  const observations: AccountingObservationRow[] = [];
  for (const tr of teamReports) {
    if (tr.differenceAssignedVsActivities !== 0) {
      observations.push({
        teamName: tr.teamName, category: 'Descuadre Presupuestal',
        detail: `Techo asignado vs. suma de actividades difiere por $${Math.abs(tr.differenceAssignedVsActivities).toLocaleString('es-CO')}.`,
        difference: tr.differenceAssignedVsActivities,
      });
    }
    if (tr.omittedItemsCount > 0) {
      observations.push({
        teamName: tr.teamName, category: 'Ítems Omitidos',
        detail: `Se omitieron ${tr.omittedItemsCount} registro(s) huérfano(s) o incompleto(s).`, difference: 0,
      });
    }
    if (tr.zeroCostActivitiesCount > 0) {
      observations.push({
        teamName: tr.teamName, category: 'Actividades en $0',
        detail: `${tr.zeroCostActivitiesCount} actividad(es) válida(s) sin costo presupuestado.`, difference: 0,
      });
    }
  }

  let overallStatus: AccountingReconciliationStatus = 'CONCILIADO';
  if (totalActivitiesCount === 0) overallStatus = 'BORRADOR';
  else if (totalDifference !== 0 || observations.length > 0) overallStatus = 'CON_OBSERVACIONES';

  return {
    title: 'Informe Contable General — Plan de Desarrollo Ministerial (PDM) / MISINCOL',
    generatedAt: `${formatBogotaDate(new Date())} ${new Date().toLocaleTimeString('es-CO', { timeZone: 'America/Bogota', hour: '2-digit', minute: '2-digit' })}`, periodLabel: `Vigencia ${periodYear}`, currency: 'COP',
    includedTeamsCount: teamReports.length - emptyTeamsCount, emptyTeamsCount, overallStatus,
    totalConsolidatedBudget, totalDistributedSum, totalActivitiesSum, totalObjectivesCount,
    totalActivitiesCount, totalDifference, totalOmittedItems, teams: teamReports, observations,
  };
}
