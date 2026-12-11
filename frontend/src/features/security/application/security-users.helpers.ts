import type { SystemRoleId } from '../domain/security.types';
import type { SystemUser } from '../domain/security-users.types';

export const NATIONAL_ROLES = new Set<SystemRoleId>(['national_director', 'director_general', 'administradora']);

export const INITIAL_SYSTEM_USERS: SystemUser[] = [
  {
    id: 'usr-1795213309999-828',
    fullName: 'Hugo Solorza',
    email: 'coordinadorequipos@misincol.org',
    role: 'national_director',
    territory: 'Sede Central Bogotá • Nacional',
    phone: '+57 315 889 4521',
  },
];

export function dedupeUsersList(list: SystemUser[]): SystemUser[] {
  const seen = new Set<string>();
  const deduped: SystemUser[] = [];
  list.forEach((u) => {
    const isHugo = (u.teamId === 'team-pastos' || u.fullName.toLowerCase().includes('hugo')) && u.role === 'team_leader';
    const role: SystemRoleId = isHugo ? 'national_director' : u.role;
    const isNat = NATIONAL_ROLES.has(role);
    const email = (u.email || '').trim().toLowerCase();
    const key = email ? `${email}::${isNat ? 'national' : (u.teamId || 'national')}::${role}` : u.id;
    if (seen.has(key)) return;
    seen.add(key);
    deduped.push({
      ...u,
      email,
      role,
      teamId: isNat ? undefined : u.teamId,
      teamName: isNat ? 'Coordinación Nacional' : u.teamName,
    });
  });
  return deduped;
}
