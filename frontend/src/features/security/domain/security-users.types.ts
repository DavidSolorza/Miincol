import type { SystemRoleId } from './security.types';

export interface SystemUser {
  id: string;
  fullName: string;
  email: string;
  role: SystemRoleId;
  teamId?: string;
  teamName?: string;
  phone?: string;
  territory?: string;
  avatarSeed?: string;
}

export interface CreateSystemUserDto {
  fullName: string;
  email: string;
  role: SystemRoleId;
  teamId?: string;
  teamName?: string;
  territory?: string;
  phone?: string;
}

export interface RoleOption {
  id: SystemRoleId;
  label: string;
  badgeClass: string;
}

export const USER_ROLE_OPTIONS: RoleOption[] = [
  {
    id: 'team_member',
    label: 'Usuario equipo',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  {
    id: 'team_leader',
    label: 'Líder equipo',
    badgeClass: 'bg-amber-50 text-amber-900 border-amber-300',
  },
  {
    id: 'director_general',
    label: 'Director general',
    badgeClass: 'bg-blue-50 text-blue-900 border-blue-200',
  },
  {
    id: 'administradora',
    label: 'Administradora',
    badgeClass: 'bg-purple-50 text-purple-900 border-purple-200',
  },
  {
    id: 'national_director',
    label: 'Coordinador de equipos',
    badgeClass: 'bg-stone-900 text-[#E67324] border-stone-800',
  },
];
