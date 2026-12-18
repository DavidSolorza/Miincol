import type { TeamSupervisionSummary, PillarWorkSummary } from '../domain/admin.types';
import type { RemoteObjective, RemoteActivity } from '../../plans/application/plan-remote-sync.helper';
import { getActivityProgress, type PhaseType } from '../../plans/domain/plan.types';
import { isValidPdfActivity } from '../../reports/application/pdfmake/pdfmake-pillars-section.helper';

const BASE_PILLARS: { id: PhaseType; label: string }[] = [
  { id: 'investigacion', label: 'Investigación y Diagnóstico' },
  { id: 'encarnacion', label: 'Encarnación y Convivencia' },
  { id: 'evangelizacion', label: 'Evangelización' },
  { id: 'entrenamiento', label: 'Entrenamiento Ministerial' },
];

const normId = (val: unknown): string => String(val ?? '').trim().toLowerCase().replace(/^(team-)+/, '');
const getActStatus = (a: RemoteActivity): string => String((a as { state?: string }).state || a.status || 'Pendiente');
const toInitState = (st: string): 'Pendiente' | 'En Proceso' | 'Completado' =>
  (st === 'Completado' || st === 'Terminado') ? 'Completado' : st === 'Pendiente' ? 'Pendiente' : 'En Proceso';

function resolvePillarId(raw?: string): PhaseType {
  const s = String(raw || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (s.includes('encarn')) return 'encarnacion';
  if (s.includes('evang')) return 'evangelizacion';
  if (s.includes('entren')) return 'entrenamiento';
  return 'investigacion';
}

function getActBudget(a: RemoteActivity): number {
  const unit = Number(a.unitBudget) || 0, times = Number(a.timesPerYear) || 1;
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
  const hasActs = Array.isArray(activities) && activities.length > 0;
  const hasObjs = Array.isArray(objectives) && objectives.length > 0;
  if (!hasActs && !hasObjs) return teams;

  return teams.map((team) => {
    const tId = normId(team.id), tSlug = normId(team.slug || team.id);
    const teamObjs = objectives.filter((o) => {
      const oid = normId(o.teamId);
      return oid === tId || (!!tSlug && oid === tSlug);
    });
    const objIdSet = new Set(teamObjs.map((o) => o.id));
    const seenActs = new Set<string>();
    const teamActs = activities.filter((a) => {
      if (!isValidPdfActivity({ description: a.description })) return false;
      if (a.id && seenActs.has(a.id)) return false;
      const matchesObj = objIdSet.has(a.objectiveId);
      const aTeam = normId((a as { teamId?: string }).teamId);
      const matchesTeamId = !!aTeam && (aTeam === tId || (!!tSlug && aTeam === tSlug));
      const objId = String(a.objectiveId ?? '').toLowerCase();
      const normObjId = normId(a.objectiveId);
      const matchesLegacy =
        objId.includes(`team-${tId}-phase-`) ||
        normObjId.startsWith(`${tId}-phase-`) ||
        (!!tSlug && (objId.includes(`team-${tSlug}-phase-`) || normObjId.startsWith(`${tSlug}-phase-`)));
      const matched = matchesObj || matchesTeamId || matchesLegacy;
      if (matched && a.id) seenActs.add(a.id);
      return matched;
    });

    const pillarSummary: PillarWorkSummary[] = BASE_PILLARS.map((p) => {
      const pObjs = teamObjs.filter((o) => resolvePillarId(o.pillarId || o.essentialArea) === p.id);
      const pObjIds = new Set(pObjs.map((o) => o.id));
      const pActs = teamActs.filter((a) => pObjIds.has(a.objectiveId) || resolvePillarId(a.essentialArea) === p.id);
      return { id: p.id, label: p.label, objectivesCount: pObjs.length, activitiesCount: pActs.length };
    });

    if (teamActs.length === 0) return teamObjs.length > 0 ? { ...team, pillarSummary } : team;

    const completed = teamActs.filter((a) => { const st = getActStatus(a); return st === 'Completado' || st === 'Terminado'; }).length;
    const pending = teamActs.filter((a) => getActStatus(a) === 'Pendiente').length;
    const total = teamActs.length;
    const progressPercentage = total > 0 ? Math.round(teamActs.reduce((s, a) => s + getActivityProgress(getActStatus(a)), 0) / total) : 0;
    const plannedBudget = teamActs.reduce((s, a) => s + getActBudget(a), 0);
    const monthlySpent = teamActs.reduce((s, a) => s + getMonthlySpent(a), 0);
    const completedBudget = teamActs.filter((a) => { const st = getActStatus(a); return st === 'Completado' || st === 'Terminado'; }).reduce((s, a) => s + getActBudget(a), 0);
    const totalBudget = plannedBudget > 0 ? plannedBudget : (Number(team.totalBudget) || 0);
    const executedBudget = monthlySpent > 0 ? monthlySpent : Math.max(completedBudget, Number(team.executedBudget) || 0);
    const activeInitiatives = teamActs.map((a) => {
      const parentObj = teamObjs.find((o) => o.id === a.objectiveId);
      return {
        title: a.description, responsible: a.responsible, state: toInitState(getActStatus(a)),
        objectiveNumber: (parentObj?.dynamicPosition || 1) as 1 | 2 | 3 | 4,
        stage: a.stage, pillarId: resolvePillarId(parentObj?.pillarId || a.essentialArea),
      };
    });
    return { ...team, totalActivities: total, completedActivities: completed, inProgressActivities: total - completed - pending, pendingActivities: pending, progressPercentage, totalBudget, executedBudget, activeInitiatives, pillarSummary };
  });
}
