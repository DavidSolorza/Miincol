import type { PhasePlan } from '../../plans/domain/plan.types';
import { getActivityProgress } from '../../plans/domain/plan.types';

export interface PlanStatsSummary {
  objectives: number;
  activities: number;
  progress: number;
  stages: Array<{ stage: string; count: number; budget: number }>;
}

export function computePlanStats(allPlans: Record<string, PhasePlan>): PlanStatsSummary {
  let objectives = 0, activities = 0, weightSum = 0;
  const stageMap = new Map<string, { count: number; budget: number }>();
  for (const p of Object.values(allPlans)) {
    for (const o of p.objectives || []) {
      objectives++;
      for (const a of o.activities || []) {
        activities++;
        weightSum += getActivityProgress(a.state);
        const st = a.stage || 'General';
        const cur = stageMap.get(st) || { count: 0, budget: 0 };
        stageMap.set(st, { count: cur.count + 1, budget: cur.budget + (Number(a.totalBudget) || 0) });
      }
    }
  }
  return {
    objectives,
    activities,
    progress: activities > 0 ? Math.round(weightSum / activities) : 0,
    stages: Array.from(stageMap.entries()).map(([stage, v]) => ({ stage, ...v })),
  };
}
