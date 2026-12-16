import type { TeamGeneralInfo, TeamMemberContact } from './general-info.types';

export function buildDefaultMembers(leader: string, teamMembers?: Array<string | { fullName?: string; name?: string; roleInTeam?: string; contactInfo?: string }>): TeamMemberContact[] {
  const safeLeader = String(leader || 'Líder en Campo');
  const clean = safeLeader.replace(/^(pr\.|pastor|hna\.|hno\.)\s+/i, '').trim().toLowerCase();
  const list = teamMembers && teamMembers.length > 0 ? teamMembers : [safeLeader];
  return list.map((item, i) => {
    const rawName = typeof item === 'string' ? item : (item?.fullName || item?.name || safeLeader);
    const nameStr = String(rawName || safeLeader);
    const isLeader = nameStr.toLowerCase().includes(clean) || (clean.length > 0 && clean.includes(nameStr.toLowerCase()));
    const role = typeof item === 'object' && item?.roleInTeam ? item.roleInTeam : (i === 0 ? 'Líder de Ministerio' : 'Integrante de Equipo');
    const phone = typeof item === 'object' && item?.contactInfo ? item.contactInfo : '';
    return { id: `m_${i + 1}`, name: isLeader ? safeLeader : nameStr, role, phone };
  });
}

export function createDefaultGeneralInfo(teamId: string, teamName = 'Misión Territorial', leader = 'Líder en Campo', teamMembers?: Array<string | { fullName?: string; name?: string }>): TeamGeneralInfo {
  return {
    teamId,
    teamData: {
      teamName, year: 2026, isYearClosed: false, population: '120.000', territory: 'Cumbal, Nariño',
      teamLeader: leader, leaderPhone: '+57 312 450 1234', evangelicalCongregationsCount: 4, evangelicalBelieversCount: 400,
      members: buildDefaultMembers(leader, teamMembers),
    },
    essentialsToDevelop: ['1. Liderazgo', '2. Desarrollo Eclesial'],
    fieldMetrics: {
      firstTimeContactedCount: 0, interestedInGospelCount: 0, heardGospelCount: 0, seekingGodCount: 0,
      gospelResponseOpportunitiesCount: 0, newBelieversCount: 0, baptizedCount: 0,
      regularBibleStudyParticipantsCount: 0, personalMentorshipCount: 0, newGroupsMeetingInYearCount: 0,
    },
    ministerialTraining: {
      practicalMinisterialTrainingCount: 0, otherAreasTrainingCount: 0, pastoralPracticalTrainingCount: 0,
      biblicalTrainingCount: 0, newChurchesPlantingTrainingCount: 0,
    },
    churchDevelopment: {
      groupsWithChurchPerspectiveCount: 0, finalChurchesCount: 0, firstGenChurchesCount: 0,
      secondGenChurchesCount: 0, thirdGenChurchesCount: 0, lostFirstGenChurchesCount: 0,
      lostSecondGenChurchesCount: 0, lostThirdGenChurchesCount: 0,
    },
    budgetBreakdown: {
      investigacionBudget: 0, encarnacionBudget: 0, evangelizacionBudget: 0,
      entrenamientoBudget: 0, autocuidadoBudget: 0, executedTotalBudget: 0,
    },
    annualMetricsHistory: {
      2025: {
        year: 2025,
        closedAt: '2025-12-31T23:59:59.000Z',
        fieldMetrics: {
          firstTimeContactedCount: 10, interestedInGospelCount: 4, heardGospelCount: 2, seekingGodCount: 1,
          gospelResponseOpportunitiesCount: 1, newBelieversCount: 1, baptizedCount: 0,
          regularBibleStudyParticipantsCount: 30, personalMentorshipCount: 8, newGroupsMeetingInYearCount: 0,
        },
        training: { practicalMinisterialTrainingCount: 6, otherAreasTrainingCount: 0, pastoralPracticalTrainingCount: 2, biblicalTrainingCount: 5, newChurchesPlantingTrainingCount: 0 },
        church: { groupsWithChurchPerspectiveCount: 0, finalChurchesCount: 1, firstGenChurchesCount: 1, secondGenChurchesCount: 0, thirdGenChurchesCount: 0, lostFirstGenChurchesCount: 0, lostSecondGenChurchesCount: 0, lostThirdGenChurchesCount: 0 },
        budgetBreakdown: { investigacionBudget: 0, encarnacionBudget: 0, evangelizacionBudget: 0, entrenamientoBudget: 0, autocuidadoBudget: 0, executedTotalBudget: 0 },
        essentialsToDevelop: ['1. Liderazgo'],
      },
    },
    updatedAt: new Date().toISOString(),
  };
}

