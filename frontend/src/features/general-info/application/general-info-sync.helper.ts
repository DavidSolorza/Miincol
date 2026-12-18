import type { TeamGeneralInfo } from '../domain/general-info.types';
import { httpClient } from '../../../core/http/httpClient';
import type { OutboxQueueService } from '../../../core/offline/application/outbox-queue.service';

export interface RemoteFieldReport {
  id: string;
  teamId: string;
  year: number;
  firstTimeContacts?: number;
  interestedPeople?: number;
  heardGospel?: number;
  seekingGodPeople?: number;
  gospelResponseOpportunities?: number;
  believersCount?: number;
  baptizedCount?: number;
  activeBibleStudies?: number;
  personalMentorships?: number;
  newGroupsMeetingInYear?: number;
  churchPerspectiveGroups?: number;
  finalChurchesCount?: number;
  churchGenerations?: number;
  ministerialTrainingCount?: number;
}

export async function syncGeneralInfoToBackend(info: TeamGeneralInfo, outbox?: OutboxQueueService): Promise<void> {
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('misincol_auth_token') : null;
  const teamId = String(info.teamId || '').trim();
  if (!token || !teamId || teamId === 'nacional') return;

  const year = Number(info.teamData?.year) || 2026;

  const reportPayload = {
    teamId,
    year,
    firstTimeContacts: Number(info.fieldMetrics?.firstTimeContactedCount) || 0,
    interestedPeople: Number(info.fieldMetrics?.interestedInGospelCount) || 0,
    heardGospel: Number(info.fieldMetrics?.heardGospelCount) || 0,
    seekingGodPeople: Number(info.fieldMetrics?.seekingGodCount) || 0,
    gospelResponseOpportunities: Number(info.fieldMetrics?.gospelResponseOpportunitiesCount) || 0,
    believersCount: Number(info.fieldMetrics?.newBelieversCount) || 0,
    baptizedCount: Number(info.fieldMetrics?.baptizedCount) || 0,
    activeBibleStudies: Number(info.fieldMetrics?.regularBibleStudyParticipantsCount) || 0,
    personalMentorships: Number(info.fieldMetrics?.personalMentorshipCount) || 0,
    newGroupsMeetingInYear: Number(info.fieldMetrics?.newGroupsMeetingInYearCount) || 0,
    churchPerspectiveGroups: Number(info.churchDevelopment?.groupsWithChurchPerspectiveCount) || 0,
    finalChurchesCount: Number(info.churchDevelopment?.finalChurchesCount) || 0,
    churchGenerations: Number(info.churchDevelopment?.firstGenChurchesCount) || 0,
    ministerialTrainingCount: Number(info.ministerialTraining?.practicalMinisterialTrainingCount) || 0,
  };

  try {
    const existing = await httpClient.get<RemoteFieldReport[]>('/reports', {
      queryParams: { teamId, year },
    }).catch(() => [] as RemoteFieldReport[]);

    if (Array.isArray(existing) && existing.length > 0 && existing[0]?.id) {
      await httpClient.put(`/reports/${existing[0].id}`, reportPayload);
    } else {
      await httpClient.post('/reports', reportPayload);
    }
  } catch (err) {
    if (outbox) {
      await outbox.enqueue({ entityType: 'report', entityId: `${teamId}-${year}`, action: 'CREATE', endpoint: '/reports', method: 'POST', payload: reportPayload }).catch(() => {});
    }
    console.warn('[GeneralInfoSync] Encolado offline para sincronización:', err);
  }

  try {
    const pop = parseInt(String(info.teamData?.population || '0').replace(/[^0-9]/g, ''), 10) || 0;
    await httpClient.patch(`/teams/${teamId}`, {
      population: pop,
      evangelicaCongregations: Number(info.teamData?.evangelicalCongregationsCount) || 0,
      evangelicalsCount: Number(info.teamData?.evangelicalBelieversCount) || 0,
      ...(info.teamData?.territory ? { location: info.teamData.territory } : {}),
      ...(info.teamData?.teamLeader ? { leader: info.teamData.teamLeader } : {}),
      ...(info.teamData?.leaderEmail ? { leaderEmail: info.teamData.leaderEmail } : {}),
    });
  } catch {
    // Si el usuario no tiene rol nacional, el servidor retornará 403 lo cual es esperado para líderes
  }
}

export async function fetchRemoteGeneralInfo(
  teamId: string,
  year: number
): Promise<Partial<TeamGeneralInfo> | null> {
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('misincol_auth_token') : null;
  if (!token) return null;

  try {
    const [reports, teamRes] = await Promise.all([
      httpClient.get<RemoteFieldReport[]>('/reports', { queryParams: { teamId, year } }).catch(() => [] as RemoteFieldReport[]),
      httpClient.get<any>(`/teams/${encodeURIComponent(teamId)}`).catch(() => null),
    ]);
    const remoteTeam = teamRes?.team || teamRes?.data || (teamRes?.id ? teamRes : null);
    const r = Array.isArray(reports) && reports.length > 0 ? reports[0] : null;
    if (!r && !remoteTeam) return null;

    const result: Partial<TeamGeneralInfo> = {};
    if (remoteTeam) {
      result.teamData = {
        teamName: remoteTeam.name || '', year, territory: remoteTeam.location || remoteTeam.region || 'Colombia',
        population: remoteTeam.population != null ? String(remoteTeam.population) : '0', teamLeader: remoteTeam.leader || 'Líder',
        leaderEmail: remoteTeam.leaderEmail || undefined, evangelicalCongregationsCount: Number(remoteTeam.evangelicaCongregations ?? 0),
        evangelicalBelieversCount: Number(remoteTeam.evangelicalsCount ?? 0), members: [],
      };
    }
    if (r) {
      result.fieldMetrics = {
        firstTimeContactedCount: r.firstTimeContacts || 0, interestedInGospelCount: r.interestedPeople || 0,
        heardGospelCount: r.heardGospel || 0, seekingGodCount: r.seekingGodPeople || 0,
        gospelResponseOpportunitiesCount: r.gospelResponseOpportunities || 0, newBelieversCount: r.believersCount || 0,
        baptizedCount: r.baptizedCount || 0, regularBibleStudyParticipantsCount: r.activeBibleStudies || 0,
        personalMentorshipCount: r.personalMentorships || 0, newGroupsMeetingInYearCount: r.newGroupsMeetingInYear || 0,
      };
      result.churchDevelopment = {
        groupsWithChurchPerspectiveCount: r.churchPerspectiveGroups || 0, finalChurchesCount: r.finalChurchesCount || 0,
        firstGenChurchesCount: r.churchGenerations || 0, secondGenChurchesCount: 0, thirdGenChurchesCount: 0,
        lostFirstGenChurchesCount: 0, lostSecondGenChurchesCount: 0, lostThirdGenChurchesCount: 0,
      };
      result.ministerialTraining = {
        practicalMinisterialTrainingCount: r.ministerialTrainingCount || 0, otherAreasTrainingCount: 0,
        pastoralPracticalTrainingCount: 0, biblicalTrainingCount: 0, newChurchesPlantingTrainingCount: 0,
      };
    }
    return result;
  } catch {
    return null;
  }
}

export function resyncAndMergeGeneralInfo(
  _teamId: string,
  localInfo: TeamGeneralInfo,
  _hasLocalSaved: boolean,
  remote: Partial<TeamGeneralInfo> | null
): Partial<TeamGeneralInfo> | null {
  if (!remote) return null;
  return {
    ...(remote.teamData ? {
      teamData: {
        ...localInfo.teamData,
        territory: remote.teamData.territory || localInfo.teamData.territory,
        population: remote.teamData.population && remote.teamData.population !== '0' ? remote.teamData.population : localInfo.teamData.population,
        teamLeader: remote.teamData.teamLeader || localInfo.teamData.teamLeader,
        leaderEmail: remote.teamData.leaderEmail || localInfo.teamData.leaderEmail,
        evangelicalCongregationsCount: remote.teamData.evangelicalCongregationsCount || localInfo.teamData.evangelicalCongregationsCount,
        evangelicalBelieversCount: remote.teamData.evangelicalBelieversCount || localInfo.teamData.evangelicalBelieversCount,
      },
    } : {}),
    ...(remote.fieldMetrics ? { fieldMetrics: { ...localInfo.fieldMetrics, ...remote.fieldMetrics } } : {}),
    ...(remote.churchDevelopment ? { churchDevelopment: { ...localInfo.churchDevelopment, ...remote.churchDevelopment, secondGenChurchesCount: localInfo.churchDevelopment.secondGenChurchesCount, thirdGenChurchesCount: localInfo.churchDevelopment.thirdGenChurchesCount } } : {}),
    ...(remote.ministerialTraining ? { ministerialTraining: { ...localInfo.ministerialTraining, ...remote.ministerialTraining, otherAreasTrainingCount: localInfo.ministerialTraining.otherAreasTrainingCount, pastoralPracticalTrainingCount: localInfo.ministerialTraining.pastoralPracticalTrainingCount, biblicalTrainingCount: localInfo.ministerialTraining.biblicalTrainingCount, newChurchesPlantingTrainingCount: localInfo.ministerialTraining.newChurchesPlantingTrainingCount } } : {}),
  };
}
