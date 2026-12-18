import type { PhasePlan, Activity, EssentialArea, ActivityState } from '../domain/plan.types';
import { httpClient } from '../../../core/http/httpClient';

export interface RemoteObjective {
  id: string;
  teamId: string;
  pillarId: string;
  dynamicPosition: number;
  title: string;
  description: string;
  essentialArea?: string;
  stage?: string;
  level?: string;
  shortTermGoal?: string;
  mediumTermGoal?: string;
  longTermGoal?: string;
}

export interface RemoteActivity {
  id: string;
  objectiveId: string;
  description: string;
  status: 'Pendiente' | 'En Proceso' | 'Completado';
  essentialArea?: string;
  stage?: string;
  areaLevel?: string;
  unitBudget?: number;
  timesPerYear?: number;
  totalBudget?: number;
  monthlyBudget?: number[] | Record<number, number>;
  frequency?: string;
  startDate?: string;
  endDate?: string;
  responsible: string;
  currentSituation?: string;
  shortTermGoal?: string;
  mediumTermGoal?: string;
  longTermGoal?: string;
}

function normalizePillar(pillar?: string): string {
  return String(pillar || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '');
}

function matchesTeam(candidateTeamId: string, targetTeamId: string): boolean {
  if (!candidateTeamId || !targetTeamId) return false;
  const rawC = String(candidateTeamId), rawT = String(targetTeamId);
  const c = rawC.toLowerCase().replace(/^team-/, ''), t = rawT.toLowerCase().replace(/^team-/, '');
  return c === t || rawC === rawT || c.startsWith(`${t}-phase-`);
}

function mapRemoteActivityToLocal(act: RemoteActivity, objNum: number): Activity {
  const unitBudget = Number(act.unitBudget) || 0;
  const times = Number(act.timesPerYear) || 1;
  const total = unitBudget > 0 ? unitBudget * times : (Number(act.totalBudget) || 0);
  const monthlyBudget = Array.isArray(act.monthlyBudget)
    ? act.monthlyBudget.reduce((acc, v, i) => ({ ...acc, [i + 1]: Number(v) || 0 }), {} as Record<number, number>)
    : (act.monthlyBudget || {});

  return {
    id: act.id, state: act.status as ActivityState, stage: act.stage || 'General',
    objectiveNumber: objNum, description: act.description || 'Sin descripción',
    currentSituation: act.currentSituation || '', essentialArea: act.essentialArea as EssentialArea | undefined,
    areaLevel: act.areaLevel, shortTermGoal: act.shortTermGoal || '',
    mediumTermGoal: act.mediumTermGoal || '', longTermGoal: act.longTermGoal || '',
    responsible: act.responsible || 'Responsable', frequency: act.frequency || 'Mensual',
    timesPerYear: times, startDate: act.startDate || '2026-01-01', endDate: act.endDate || '2026-12-31',
    totalWeeks: 52, remainingWeeks: 52, unitBudget, totalBudget: total, monthlyBudget,
  };
}

export async function fetchRemotePlansForTeam(
  teamId: string,
  basePlans: Record<string, PhasePlan>
): Promise<Record<string, PhasePlan> | null> {
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('misincol_auth_token') : null;
  if (!token) return null;

  try {
    const [allObjs, allActs] = await Promise.all([
      httpClient.get<RemoteObjective[]>('/objectives').catch(() => [] as RemoteObjective[]),
      httpClient.get<RemoteActivity[]>('/activities').catch(() => [] as RemoteActivity[]),
    ]);

    const teamObjs = (allObjs || []).filter((o) => matchesTeam(o.teamId, teamId));
    const teamActs = (allActs || []).filter((a) =>
      matchesTeam(a.objectiveId, teamId) || teamObjs.some((o) => o.id === a.objectiveId)
    );

    if (teamObjs.length === 0 && teamActs.length === 0) return null;

    const cloned: Record<string, PhasePlan> = JSON.parse(JSON.stringify(basePlans));

    for (const phaseKey of Object.keys(cloned)) {
      const phaseId = normalizePillar(phaseKey);
      const phaseObjs = teamObjs
        .filter((o) => normalizePillar(o.pillarId) === phaseId)
        .sort((a, b) => (a.dynamicPosition || 1) - (b.dynamicPosition || 1));

      if (phaseObjs.length > 0) {
        const prevObjs = cloned[phaseKey].objectives || [];
        cloned[phaseKey].objectives = phaseObjs.map((o, idx) => {
          const objNum = idx + 1;
          const dynPos = o.dynamicPosition || objNum;
          const actsForObj = teamActs.filter((a) => {
            const oid = String(a.objectiveId || '').toLowerCase();
            return a.objectiveId === o.id || oid.includes(`phase-${phaseKey.toLowerCase()}-obj-${objNum}`) || oid.includes(`phase-${phaseKey.toLowerCase()}-obj-${dynPos}`);
          });
          const mappedRemote = actsForObj.map((a) => mapRemoteActivityToLocal(a, objNum));
          const prevObj = prevObjs.find((p) => p.id === o.id || p.number === objNum);
          const mergedRemote = mappedRemote.map((r) => {
            const loc = prevObj?.activities?.find((a) => a.id === r.id);
            return loc ? { ...r, currentSituation: r.currentSituation || loc.currentSituation || '', shortTermGoal: r.shortTermGoal || loc.shortTermGoal || '', mediumTermGoal: r.mediumTermGoal || loc.mediumTermGoal || '', longTermGoal: r.longTermGoal || loc.longTermGoal || '' } : r;
          });
          const remoteIds = new Set(mergedRemote.map((a) => a.id));
          const unsyncedLocal = (prevObj?.activities || []).filter((a) => a.id?.startsWith('act-') && !remoteIds.has(a.id));
          return { id: o.id, number: objNum, title: o.title, description: o.description || '', essentialArea: o.essentialArea as EssentialArea | undefined, stage: o.stage, areaLevel: o.level, shortTermGoal: o.shortTermGoal, mediumTermGoal: o.mediumTermGoal, longTermGoal: o.longTermGoal, activities: [...unsyncedLocal, ...mergedRemote] };
        });
      } else {
        const phaseActs = teamActs.filter((a) => a.objectiveId.toLowerCase().includes(`phase-${phaseId}-obj-`));
        if (phaseActs.length > 0) {
          const existing = cloned[phaseKey].objectives || [];
          const byNum = new Map<number, RemoteActivity[]>();
          for (const a of phaseActs) {
            const match = a.objectiveId.match(/phase-[^-]+-obj-(\d+)/i);
            const num = match ? Number(match[1]) : 1;
            byNum.set(num, [...(byNum.get(num) || []), a]);
          }
          cloned[phaseKey].objectives = Array.from(byNum.entries())
            .sort(([a], [b]) => a - b)
            .map(([objNum, acts]) => {
              const prev = existing.find((o) => o.number === objNum);
              return {
                id: prev?.id, number: objNum, title: prev?.title || `Objetivo Estratégico #${objNum}`,
                description: prev?.description || '', essentialArea: prev?.essentialArea, stage: prev?.stage,
                areaLevel: prev?.areaLevel, shortTermGoal: prev?.shortTermGoal, mediumTermGoal: prev?.mediumTermGoal,
                longTermGoal: prev?.longTermGoal, activities: acts.map((a) => mapRemoteActivityToLocal(a, objNum)),
              };
            });
        } else if (teamObjs.length > 0) {
          cloned[phaseKey].objectives = (cloned[phaseKey].objectives || []).filter((o) =>
            (o.activities || []).some((a) => a.id?.startsWith('act-'))
          );
        }
      }
    }

    return cloned;
  } catch (err) {
    console.warn('[PlanRemoteSync] No fue posible sincronizar planes remotos:', err);
    return null;
  }
}
