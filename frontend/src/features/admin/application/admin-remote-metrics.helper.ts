import type { TeamSupervisionSummary } from '../domain/admin.types';
import type { RemoteObjective, RemoteActivity } from '../../plans/application/plan-remote-sync.helper';
import { getActivityProgress } from '../../plans/domain/plan.types';

const normId = (val: unknown): string => String(val ?? '').trim().toLowerCase().replace(/^(team-)+/, '');
const getActStatus = (a: RemoteActivity): string => String((a as { state?: string }).state || a.status || 'Pendiente');
const toInitState = (st: string): 'Pendiente' | 'En Proceso' | 'Completado' =>
  (st === 'Completado' || st === 'Terminado') ? 'Completado' : st === 'Pendiente' ? 'Pendiente' : 'En Proceso';

function getActBudget(a: RemoteActivity): number {
  const unit = Number(a.unitBudget) || 0;
  const times = Number(a.timesPerYear) || 1;
  return unit > 0 ? unit * times : (Number(a.totalBudget) || 0);
}

function getMonthlySpent(a: RemoteActivity): number {
  const mb = a.monthlyBudget;
  if (Array.isArray(mb)) return mb.reduce((s, v) => s + (Number(v) || 0), 0);
  if (mb && typeof mb === 'object') return Object.values(mb).reduce((s, v) => s + (Number(v) || 0), 0);
  return 0;
}

export function enrichTeamsWithRemoteActivities(
  teams: TeamSupervisionSummary[],
  objectives: RemoteObjective[],
  activities: RemoteActivity[]
): TeamSupervisionSummary[] {
  if (!Array.isArray(activities) || activities.length === 0) return teams;
  return teams.map((team) => {
    const tId = normId(team.id);
    const tSlug = normId(team.slug || team.id);
    const eth = normId(team.ethnicity);
    const teamObjs = objectives.filter((o) => {
      const oid = normId(o.teamId);
      return oid === tId || oid === tSlug || (!!eth && oid === eth);
    });
    const objIdSet = new Set(teamObjs.map((o) => o.id));
    const teamActs = activities.filter((a) => {
      if (objIdSet.has(a.objectiveId)) return true;
      const aTeam = normId((a as { teamId?: string }).teamId);
      if (aTeam && (aTeam === tId || aTeam === tSlug || (!!eth && aTeam === eth))) return true;
      const objId = String(a.objectiveId ?? '').toLowerCase();
      return objId.includes(`team-${tId}-phase-`) || objId.includes(`team-${tSlug}-phase-`) || (!!eth && objId.includes(`team-${eth}-phase-`));
    });
    if (teamActs.length === 0) return team;

    const completed = teamActs.filter((a) => { const st = getActStatus(a); return st === 'Completado' || st === 'Terminado'; }).length;
    const pending = teamActs.filter((a) => getActStatus(a) === 'Pendiente').length;
    const inProgress = teamActs.length - completed - pending;
    const total = teamActs.length;
    const progressPercentage = total > 0
      ? Math.round(teamActs.reduce((s, a) => s + getActivityProgress(getActStatus(a)), 0) / total)
      : 0;
    const plannedBudget = teamActs.reduce((s, a) => s + getActBudget(a), 0);
    const monthlySpent = teamActs.reduce((s, a) => s + getMonthlySpent(a), 0);
    const completedBudget = teamActs
      .filter((a) => { const st = getActStatus(a); return st === 'Completado' || st === 'Terminado'; })
      .reduce((s, a) => s + getActBudget(a), 0);
    const totalBudget = Number(team.totalBudget) > 0 ? Number(team.totalBudget) : plannedBudget;
    const executedBudget = monthlySpent > 0 ? monthlySpent : Math.max(completedBudget, Number(team.executedBudget) || 0);
    const activeInitiatives = teamActs.map((a) => ({
      title: a.description,
      responsible: a.responsible,
      state: toInitState(getActStatus(a)),
      objectiveNumber: (teamObjs.find((o) => o.id === a.objectiveId)?.dynamicPosition || 1) as 1 | 2 | 3 | 4,
      stage: a.stage,
    }));
    return { ...team, totalActivities: total, completedActivities: completed, inProgressActivities: inProgress, pendingActivities: pending, progressPercentage, totalBudget, executedBudget, activeInitiatives };
  });
}
