export interface AuthSession {
  role: 'admin' | 'director_general' | 'administradora' | 'team' | 'member';
  teamId?: string;
  userName: string;
  backendRole?: string;
  displayRoleLabel?: string;
}

export const STORAGE_KEY_AUTH = 'misincol_auth_session';
