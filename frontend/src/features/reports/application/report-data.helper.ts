import type { PhasePlan, Activity } from '../../plans/domain/plan.types';
import type { MinistryBudgetReportData, MinistryObjectiveReport } from '../domain/report.types';
import { formatBogotaDate } from '../../../shared/utils/bogota-time.helper';
import { isValidPdfActivity } from './pdfmake/pdfmake-pillars-section.helper';

// Resumen de un objetivo estratégico con el conteo de sus actividades y presupuesto
export interface ReportObjectiveSummary {
  number: number;
  title: string;
  description: string;
  totalBudget: number;
  activitiesCount: number;
  completedCount: number;
  inProgressCount: number;
  pendingCount: number;
  activities: Activity[];
}

// Modelo de datos completo requerido para renderizar e imprimir el informe ejecutivo
export interface ReportData {
  teamName: string;
  teamLeader: string;
  teamMembers: string[];
  phaseName: string;
  startDate: string;
  totalBudget: number;
  totalActivities: number;
  completedCount: number;
  inProgressCount: number;
  pendingCount: number;
  progressPercentage: number;
  objectivesSummary: ReportObjectiveSummary[];
  generatedAt: string;
}

// Construye y consolida todas las métricas presupuestales y de avance a partir de un PhasePlan
export const buildReportData = (plan: PhasePlan): ReportData => {
  let totalBudget = 0;
  let totalActivities = 0;
  let completedCount = 0;
  let inProgressCount = 0;
  let pendingCount = 0;

  const objectivesSummary: ReportObjectiveSummary[] = plan.objectives.map((obj) => {
    const objBudget = obj.activities.reduce((sum, a) => {
      const u = Number(a.unitBudget) || 0, t = Number(a.timesPerYear) || 1;
      return sum + (u > 0 ? u * t : (Number(a.totalBudget) || 0));
    }, 0);
    const objCompleted = obj.activities.filter((a) => a.state === 'Completado').length;
    const objInProgress = obj.activities.filter((a) => a.state === 'En Proceso').length;
    const objPending = obj.activities.filter((a) => a.state === 'Pendiente').length;

    totalBudget += objBudget;
    totalActivities += obj.activities.length;
    completedCount += objCompleted;
    inProgressCount += objInProgress;
    pendingCount += objPending;

    return {
      number: obj.number,
      title: obj.title,
      description: obj.description,
      totalBudget: objBudget,
      activitiesCount: obj.activities.length,
      completedCount: objCompleted,
      inProgressCount: objInProgress,
      pendingCount: objPending,
      activities: obj.activities,
    };
  });

  const progressPercentage =
    totalActivities > 0 ? Math.round((completedCount / totalActivities) * 100) : 0;

  return {
    teamName: plan.teamName,
    teamLeader: plan.teamLeader,
    teamMembers: plan.teamMembers,
    phaseName: plan.phaseName,
    startDate: plan.startDate,
    totalBudget,
    totalActivities,
    completedCount,
    inProgressCount,
    pendingCount,
    progressPercentage,
    objectivesSummary,
    generatedAt: formatBogotaDate(new Date(), {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }),
  };
};

export const buildConsolidatedReportData = (
  allPlans: Record<string, PhasePlan>,
  fallbackPlan: PhasePlan
): ReportData => {
  const plans = Object.values(allPlans || {});
  if (plans.length <= 1) return buildReportData(plans[0] || fallbackPlan);
  const combined: PhasePlan = {
    ...fallbackPlan,
    phaseName: 'Consolidado Integral (Todos los Pilares)',
    objectives: plans.flatMap((p) => p.objectives || []),
  };
  return buildReportData(combined);
};

export const buildMinistryPreviewFromPlans = (
  allPlans: Record<string, PhasePlan>,
  teamId: string,
  teamName: string,
  leaderName: string,
  remoteFallback?: MinistryBudgetReportData | null
): MinistryBudgetReportData => {
  const plans = Object.values(allPlans || {});
  const objectives: MinistryObjectiveReport[] = [];
  let totalBudget = 0;

  for (const plan of plans) {
    for (const obj of plan.objectives || []) {
      const acts = (obj.activities || [])
        .filter((a) => isValidPdfActivity(a))
        .map((a) => {
          const u = Number(a.unitBudget) || 0;
          const t = Number(a.timesPerYear) || 1;
          const cost = u > 0 ? u * t : (Number(a.totalBudget) || 0);
          return {
            id: a.id,
            title: a.description,
            description: a.description,
            budgetedCost: cost,
            status: a.state,
            frequency: a.frequency,
          };
        });
      const objBudget = acts.reduce((sum, a) => sum + a.budgetedCost, 0);
      totalBudget += objBudget;
      objectives.push({
        id: obj.id || `${plan.phaseId}-${obj.number}`,
        number: obj.number,
        pillarName: plan.phaseName,
        title: obj.title,
        distributedCost: objBudget,
        activities: acts,
      });
    }
  }

  if (!objectives.length && remoteFallback?.objectives?.length) return remoteFallback;
  return { teamId, teamName, leaderName, totalBudget, objectives };
};

