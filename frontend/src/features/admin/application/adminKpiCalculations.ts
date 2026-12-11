// Función pura que calcula los KPIs nacionales (misioneros, presupuesto, avance y alertas)
import type { TeamSupervisionSummary, NationalKpis } from '../domain/admin.types';

export const calculateNationalKpis = (teams: TeamSupervisionSummary[]): NationalKpis => { // Agrega métricas de todos los equipos activos
  let totalMissionaries = 0;
  let totalNationalBudget = 0;
  let totalExecutedBudget = 0;
  let totalActivities = 0;
  let completedActivities = 0;
  let activeCriticalAlerts = 0;
  let totalProgressSum = 0;

  teams.forEach((team) => {
    totalMissionaries += Number(team.membersCount) || (Array.isArray(team.members) ? team.members.length : 0);
    totalNationalBudget += Number(team.totalBudget) || 0;
    totalExecutedBudget += Number(team.executedBudget) || 0;
    totalActivities += Number(team.totalActivities) || 0;
    completedActivities += Number(team.completedActivities) || 0;
    totalProgressSum += Number(team.progressPercentage) || 0;
    if (team.criticalAlert) activeCriticalAlerts += 1;
  });

  const totalTeams = teams.length;
  const nationalAverageProgress = totalTeams > 0 ? Math.round(totalProgressSum / totalTeams) : 0;

  return {
    totalTeams,
    totalMissionaries,
    totalNationalBudget,
    totalExecutedBudget,
    nationalAverageProgress,
    activeCriticalAlerts,
    totalActivities,
    completedActivities,
  };
};
