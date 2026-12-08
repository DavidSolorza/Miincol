import type { PhasePlan, PhaseType } from '../domain/plan.types';
import type { OutboxQueueService } from '../../../core/offline/application/outbox-queue.service';
import type { RemoteObjective, RemoteActivity } from './plan-remote-sync.helper';
import { queueActivityMutation, queueObjectiveMutation } from './plan-outbox.helper';
import { httpClient } from '../../../core/http/httpClient';
import { serviceBus } from '../../../core/bus';

const norm = (val: unknown): string => String(val ?? '').trim().toLowerCase();

export function mergeRemoteWithLocalPlans(
  remotePlans: Record<string, PhasePlan>,
  localPlans: Record<string, PhasePlan>
): Record<string, PhasePlan> {
  const merged: Record<string, PhasePlan> = JSON.parse(JSON.stringify(remotePlans));
  for (const pk of Object.keys(localPlans)) {
    const locObjs = localPlans[pk]?.objectives || [];
    if (!merged[pk]) { merged[pk] = JSON.parse(JSON.stringify(localPlans[pk])); continue; }
    const remObjs = merged[pk].objectives || [];

    for (const lo of locObjs) {
      const target = remObjs.find((ro) => (ro.id && lo.id && ro.id === lo.id) || norm(ro.title) === norm(lo.title) || ro.number === lo.number);
      if (!target) {
        remObjs.push(JSON.parse(JSON.stringify(lo)));
        continue;
      }
      for (const la of lo.activities || []) {
        const hasAct = (target.activities || []).some(
          (ra) => ra.id === la.id || (norm(ra.description) === norm(la.description) && norm(ra.stage) === norm(la.stage))
        );
        if (!hasAct) target.activities = [...(target.activities || []), JSON.parse(JSON.stringify(la))];
      }
    }
    merged[pk].objectives = remObjs.sort((a, b) => a.number - b.number);
  }
  return merged;
}

export async function pushUnsyncedLocalPlans(
  teamId: string,
  localPlans: Record<string, PhasePlan>,
  outbox: OutboxQueueService,
  remoteObjs: RemoteObjective[],
  remoteActs: RemoteActivity[]
): Promise<number> {
  const flagKey = `misincol_resync_plans_v2_${teamId}`;
  try {
    if (typeof localStorage !== 'undefined' && localStorage.getItem(flagKey)) return 0;
  } catch { /* ignore */ }

  let queued = 0;
  const pendingIds = await outbox.getPendingEntityIds('activity');
  for (const [pk, plan] of Object.entries(localPlans)) {
    const phaseId = pk as PhaseType;
    for (const obj of plan.objectives || []) {
      const remObj = remoteObjs.find((ro) => (obj.id && ro.id === obj.id) || (norm(ro.pillarId) === norm(pk) && norm(ro.title) === norm(obj.title)));
      if (!remObj && obj.title && !obj.title.startsWith('Objetivo Estratégico #')) {
        queueObjectiveMutation(outbox, 'CREATE', obj.number, teamId, phaseId, obj);
        queued++;
      }
      for (const act of obj.activities || []) {
        if (pendingIds.has(act.id)) continue;
        const existsRemote = remoteActs.some(
          (ra) => ra.id === act.id || (norm(ra.description) === norm(act.description) && norm(ra.responsible) === norm(act.responsible))
        );
        if (!existsRemote) {
          queueActivityMutation(outbox, 'CREATE', act.id, teamId, phaseId, { ...act, objectiveRemoteId: remObj?.id || obj.id });
          queued++;
        }
      }
    }
  }
  try { if (typeof localStorage !== 'undefined') localStorage.setItem(flagKey, new Date().toISOString()); } catch { /* ignore */ }
  return queued;
}

export async function resyncLocalPlansFromMachine(
  teamId: string,
  phaseId: PhaseType,
  localPlans: Record<string, PhasePlan>,
  outbox: OutboxQueueService
): Promise<void> {
  if (typeof localStorage === 'undefined' || !localStorage.getItem('misincol_auth_token')) return;
  await outbox.requeueFailedMutations?.();
  const [rObjs, rActs] = await Promise.all([
    httpClient.get<RemoteObjective[]>('/objectives').catch(() => [] as RemoteObjective[]),
    httpClient.get<RemoteActivity[]>('/activities').catch(() => [] as RemoteActivity[]),
  ]);
  const q = await pushUnsyncedLocalPlans(teamId, localPlans, outbox, rObjs || [], rActs || []);
  if (q > 0) serviceBus.publish('pdm:plan_persisted', { teamId, phaseId });
}
