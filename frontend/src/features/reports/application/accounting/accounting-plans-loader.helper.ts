import type { TeamSupervisionSummary } from '../../../admin/domain/admin.types';
import type { PhasePlan, PhaseType } from '../../../plans/domain/plan.types';
import { createCustomPlanForTeam } from '../../../plans/application/teamPhaseMetrics';
import { httpClient } from '../../../../core/http/httpClient';

const PHASE_KEYS: PhaseType[] = ['investigacion', 'encarnacion', 'evangelizacion', 'entrenamiento', 'autocuidado'];
const normId = (val: unknown): string => String(val ?? '').trim().toLowerCase().replace(/^(team-)+/, '');

function resolvePillarId(raw?: string): PhaseType {
  const s = String(raw || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (s.includes('encarn')) return 'encarnacion';
  if (s.includes('evang')) return 'evangelizacion';
  if (s.includes('entren')) return 'entrenamiento';
  if (s.includes('autocuid')) return 'autocuidado';
  return 'investigacion';
}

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

    const allActs = Array.isArray(acts) ? acts : [];
    for (const t of teams) {
      const base = createCustomPlanForTeam(t.id, t);
      const tId = normId(t.id), tSlug = normId(t.slug || t.id);
      const tObjs = objs.filter((o) => { const oid = normId(o.teamId); return oid === tId || (!!tSlug && oid === tSlug); });
      if (tObjs.length === 0) continue;

      for (const pk of PHASE_KEYS) {
        const phaseObjs = tObjs
          .filter((o) => resolvePillarId(o.phaseId || o.pillarId || o.essentialArea) === pk)
          .sort((a, b) => Number(a.dynamicPosition ?? a.number ?? 0) - Number(b.dynamicPosition ?? b.number ?? 0));
        if (phaseObjs.length === 0 && (result[t.id]?.[pk]?.objectives?.length || 0) > 0) {
          base[pk] = result[t.id][pk];
          continue;
        }
        base[pk].objectives = phaseObjs.map((o, idx) => {
          const objNum = Number(o.dynamicPosition ?? o.number ?? idx + 1);
          const matchedActs = allActs.filter((a) => {
            if (a.objectiveId && o.id && a.objectiveId === o.id) return true;
            const aTeam = normId(a.teamId);
            const sameTeam = !!aTeam && (aTeam === tId || (!!tSlug && aTeam === tSlug));
            return sameTeam && resolvePillarId(a.phaseId || a.essentialArea) === pk && Number(a.objectiveNumber ?? 1) === objNum;
          });
          const sourceActs = matchedActs.length > 0 ? matchedActs : (Array.isArray(o.activities) ? o.activities : []);
          const objActs = sourceActs.map((a: any) => {
            const u = Number(a.unitBudget) || 0, t = Math.max(1, Number(a.timesPerYear) || 1);
            return { ...a, state: a.state || a.status || 'Pendiente', totalBudget: u > 0 ? u * t : (Number(a.totalBudget) || 0) };
          });
          return { ...o, number: objNum, activities: objActs };
        });
      }
      result[t.id] = base;
    }
  } catch { /* fallback to local */ }

  return result;
}
