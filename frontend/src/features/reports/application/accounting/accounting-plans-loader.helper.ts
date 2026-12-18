import type { TeamSupervisionSummary } from '../../../admin/domain/admin.types';
import type { PhasePlan, PhaseType } from '../../../plans/domain/plan.types';
import { createCustomPlanForTeam } from '../../../plans/application/teamPhaseMetrics';
import { httpClient } from '../../../../core/http/httpClient';

const PHASE_KEYS: PhaseType[] = ['investigacion', 'encarnacion', 'evangelizacion', 'entrenamiento', 'autocuidado'];

export async function loadPlansByTeamForAccounting(teams: TeamSupervisionSummary[]): Promise<Record<string, Record<string, PhasePlan>>> {
  const result: Record<string, Record<string, PhasePlan>> = {};
  for (const t of teams) {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(`misincol_pdm_plans_${t.id}`) : null;
      result[t.id] = raw ? JSON.parse(raw) : createCustomPlanForTeam(t.id, t);
    } catch {
      result[t.id] = createCustomPlanForTeam(t.id, t);
    }
  }

  try {
    const hasToken = typeof localStorage !== 'undefined' && Boolean(localStorage.getItem('misincol_auth_token'));
    if (!hasToken) return result;
    const [objs, acts] = await Promise.all([
      httpClient.get<any[]>('/objectives').catch(() => []),
      httpClient.get<any[]>('/activities').catch(() => []),
    ]);
    if (!Array.isArray(objs) || objs.length === 0) return result;

    for (const t of teams) {
      const base = createCustomPlanForTeam(t.id, t);
      const tObjs = objs.filter((o) => o.teamId === t.id || (t.slug && o.teamId === t.slug));
      if (tObjs.length === 0) continue;

      for (const pk of PHASE_KEYS) {
        const phaseObjs = tObjs.filter((o) => o.phaseId === pk).sort((a, b) => Number(a.number || 0) - Number(b.number || 0));
        if (phaseObjs.length === 0 && (result[t.id]?.[pk]?.objectives?.length || 0) > 0) {
          base[pk] = result[t.id][pk];
          continue;
        }
        base[pk].objectives = phaseObjs.map((o) => {
          const matchedActs = (Array.isArray(acts) ? acts : [])
            .filter((a) => a.objectiveId === o.id || ((a.teamId === t.id || a.teamId === t.slug) && (!a.phaseId || a.phaseId === pk) && Number(a.objectiveNumber) === Number(o.number)));
          const sourceActs = matchedActs.length > 0 ? matchedActs : (Array.isArray(o.activities) ? o.activities : []);
          const objActs = sourceActs.map((a: any) => ({
            ...a,
            totalBudget: Number(a.totalBudget) > 0 ? Number(a.totalBudget) : (Number(a.unitBudget) || 0) * Math.max(1, Number(a.timesPerYear) || 1),
          }));
          return { ...o, activities: objActs };
        });
      }
      result[t.id] = base;
    }
  } catch { /* fallback to local */ }

  return result;
}
