import type { TeamGeneralInfo, TeamMemberContact } from './general-info.types';

export type TeamMemberInput = string | { fullName?: string; name?: string; roleInTeam?: string; contactInfo?: string };

export function normalizeMemberRole(role?: string, isLeader = false): string {
  const trimmed = String(role || '').trim();
  if (!trimmed) return isLeader ? 'Líder de equipo' : 'Misionero';
  if (/^(l[ií]der\s+pastoral|pastor\s+l[ií]der|l[ií]der\s+de\s+ministerio|l[ií]der\s+misionero|l[ií]der\s+de\s+equipo|l[ií]der\s+equipo)$/i.test(trimmed)) {
    return 'Líder de equipo';
  }
  if (/^(misionero\s+de\s+campo|integrante\s+de\s+equipo|usuario\s+(de\s+)?equipo)$/i.test(trimmed)) {
    return 'Misionero';
  }
  return trimmed;
}

export function buildDefaultMembers(leader: string, teamMembers?: TeamMemberInput[]): TeamMemberContact[] {
  const safeLeader = String(leader || 'Líder en Campo').trim();
  const clean = safeLeader.replace(/^(pr\.|pastor|hna\.|hno\.)\s+/i, '').trim().toLowerCase();
  const rawList = teamMembers && teamMembers.length > 0 ? [...teamMembers] : [safeLeader];
  const hasLeader = rawList.some((item) => {
    const n = (typeof item === 'string' ? item : (item?.fullName || item?.name || '')).toLowerCase().trim();
    return n && (n.includes(clean) || (clean.length > 0 && clean.includes(n)));
  });
  if (!hasLeader && safeLeader) rawList.unshift(safeLeader);

  const seen = new Set<string>();
  const result: TeamMemberContact[] = [];
  rawList.forEach((item, i) => {
    const rawName = typeof item === 'string' ? item : (item?.fullName || item?.name || safeLeader);
    const nameStr = String(rawName || safeLeader).trim();
    const key = nameStr.toLowerCase();
    if (!key || seen.has(key)) return;
    seen.add(key);
    const isLeader = key.includes(clean) || (clean.length > 0 && clean.includes(key));
    const role = normalizeMemberRole(typeof item === 'object' ? item?.roleInTeam : undefined, isLeader || i === 0);
    const phone = typeof item === 'object' && item?.contactInfo ? item.contactInfo : '';
    result.push({ id: `m_${result.length + 1}`, name: isLeader ? safeLeader : nameStr, role, phone });
  });
  return result;
}

export function mergeTeamMembers(
  existingMembers: TeamMemberContact[] | undefined,
  leader: string,
  teamMembers?: TeamMemberInput[]
): TeamMemberContact[] {
  const canonical = buildDefaultMembers(leader, teamMembers);
  if (!existingMembers || existingMembers.length === 0) return canonical;

  const byName = new Map<string, TeamMemberContact>();
  for (const m of existingMembers) {
    const key = String(m.name || '').trim().toLowerCase();
    if (!key) continue;
    const isLegacyLeader = /l[ií]der\s+pastoral|pastor\s+l[ií]der|l[ií]der\s+de\s+ministerio/i.test(m.role || '');
    byName.set(key, { ...m, role: normalizeMemberRole(m.role, isLegacyLeader) });
  }
  for (const c of canonical) {
    const key = c.name.trim().toLowerCase();
    if (!byName.has(key)) {
      byName.set(key, { ...c, id: `m_${byName.size + 1}` });
    }
  }
  return Array.from(byName.values());
}

export function collectTeamMemberSources(
  team: { id: string; members?: string[] },
  summary: { slug?: string; membersWithAccounts?: Array<{ fullName: string; roleInTeam?: string }> } | undefined,
  users: Array<{ fullName: string; teamId?: string; role: string }>
): { sources: TeamMemberInput[]; sig: string } {
  const assigned = users.filter((u) => u.teamId === team.id || (!!summary?.slug && u.teamId === summary.slug));
  const sources: TeamMemberInput[] = [
    ...(summary?.membersWithAccounts || []),
    ...assigned.map((u) => ({ fullName: u.fullName, roleInTeam: u.role === 'team_leader' ? 'Líder de equipo' : 'Misionero' })),
    ...(team.members || []),
  ];
  const sig = sources.map((s) => (typeof s === 'string' ? s : s.fullName || s.name || '')).join('|');
  return { sources, sig };
}

export function createDefaultGeneralInfo(
  teamId: string,
  teamName = 'Misión Territorial',
  leader = 'Líder en Campo',
  teamMembers?: Array<string | { fullName?: string; name?: string }>,
  teamMeta?: { territory?: string; leaderEmail?: string; population?: string }
): TeamGeneralInfo {
  return {
    teamId,
    teamData: {
      teamName, year: 2026, isYearClosed: false,
      population: teamMeta?.population || '0',
      territory: teamMeta?.territory || 'Colombia',
      teamLeader: leader,
      leaderEmail: teamMeta?.leaderEmail || undefined,
      evangelicalCongregationsCount: 0, evangelicalBelieversCount: 0,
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

