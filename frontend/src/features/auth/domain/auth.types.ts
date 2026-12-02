/**
 * Dominio de Autenticación y Equipos de Misión
 */

// Rol operativo dentro de la plataforma (administrador nacional o equipo territorial)
export type UserRole = 'admin' | 'director_general' | 'administradora' | 'team' | 'member' | 'ROLE_NACIONAL' | 'ROLE_LIDER' | 'ROLE_USUARIO' | 'ROLE_ADMINISTRADORA';

// Información estructural de un equipo misionero territorial
export interface MissionaryTeam {
  id: string;
  name: string;
  ethnicity: string;
  region: string;
  leader: string;
  members: string[];
  themeColor?: string;
  leaderPhone?: string;
}

// Datos de la sesión activa del usuario autenticado
export interface UserSession {
  userId: string;
  userName: string;
  email: string;
  role: 'Líder Ministerial' | 'Misionero en Campo' | 'Coordinador Nacional';
  activeTeamId: string;
}

// Tipos de acceso y vista devueltos por el backend
export type BackendLoginAccessType = 'COORDINADOR' | 'LIDER';
export type BackendLoginView = 'ADMIN_DASHBOARD' | 'TEAM_VIEW';

export interface BackendLoginResponse {
  success: boolean;
  token?: string;
  accessToken?: string;
  accessType?: BackendLoginAccessType;
  view?: BackendLoginView;
  user?: {
    id: string;
    email: string;
    fullName: string;
    role: string;
    accessType?: BackendLoginAccessType;
    view?: BackendLoginView;
    teamId?: string | null;
    isCoordinator?: boolean;
    loginMode?: string;
  };
}

