import type { TeamSupervisionSummary } from '../domain/admin.types';
import type { RemoteObjective, RemoteActivity } from '../../plans/application/plan-remote-sync.helper';

const normId = (val: unknown): string => String(val ?? '').toLowerCase().replace(/^team-/, '');

export function enrichTeamsWithRemoteActivities(
  teams: TeamSupervisionSummary[],
  objectives: RemoteObjective[],
  activities: RemoteActivity[]
): TeamSupervisionSummary[] {
  if (!Array.isArray(activities) || activities.length === 0) return teams;
  return teams.map((team) => {
    const tId = normId(team.id);
    const tSlug = normId(team.slug || team.id);
    const teamObjs = objectives.filter((o) => normId(o.teamId) === tId || normId(o.teamId) === tSlug);
    const teamActs = activities.filter((a) => {
      const objId = String(a.objectiveId ?? '').toLowerCase();
      return objId.startsWith(`team-${tId}-phase-`) || objId.startsWith(`team-${tSlug}-phase-`) || teamObjs.some((o) => o.id === a.objectiveId);
    });
    if (teamActs.length === 0 && (team.totalActivities || 0) > 0) return team;
    if (teamActs.length === 0) return team;

    const completed = teamActs.filter((a) => a.status === 'Completado').length;
    const inProgress = teamActs.filter((a) => a.status === 'En Proceso').length;
    const pending = teamActs.filter((a) => a.status === 'Pendiente').length;
    const total = teamActs.length;
    const progressPercentage = total > 0 ? Math.round((completed / total) * 100) : 0;
    const executedBudget = teamActs
      .filter((a) => a.status === 'Completado')
      .reduce((s, a) => s + ((Number(a.unitBudget) || 0) * (Number(a.timesPerYear) || 1) || Number(a.totalBudget) || 0), 0);
    const activeInitiatives = teamActs.map((a) => ({
      title: a.description,
      responsible: a.responsible,
      state: a.status,
      objectiveNumber: (teamObjs.find((o) => o.id === a.objectiveId)?.dynamicPosition || 1) as 1 | 2 | 3 | 4,
      stage: a.stage,
    }));
    return { ...team, totalActivities: total, completedActivities: completed, inProgressActivities: inProgress, pendingActivities: pending, progressPercentage, executedBudget, activeInitiatives };
  });
}
