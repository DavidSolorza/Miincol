import { httpClient } from '../../../core/http/httpClient';

export interface PasswordResetResult {
  ok: boolean;
  message?: string;
}

const RESET_ALLOWED_ROLES = new Set([
  'ROLE_NACIONAL',
  'ROLE_COORDINADORA_NACIONAL',
  'ROLE_DIRECTOR_GENERAL',
  'national_director',
  'director_general',
  'administradora',
  'coordinador general',
]);

export function canResetIndividualPassword(role?: string): boolean {
  if (!role) return false;
  const trimmed = role.trim();
  if (RESET_ALLOWED_ROLES.has(trimmed)) return true;
  const normalized = trimmed
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  return RESET_ALLOWED_ROLES.has(normalized);
}

export async function resetUserPasswordInBackend(
  userId: string,
  newPassword: string,
  userEmail?: string
): Promise<PasswordResetResult> {
  const password = String(newPassword || '').trim();
  if (password.length < 6) {
    return { ok: false, message: 'La contraseña debe tener al menos 6 caracteres.' };
  }

  let targetId = userId;
  let lastErr: any = null;

  try {
    if (!targetId.startsWith('usr-')) {
      await httpClient.patch(`/users/${encodeURIComponent(targetId)}/password`, { newPassword: password });
      return { ok: true };
    }
  } catch (err: any) {
    lastErr = err;
  }

  const st = lastErr?.status || lastErr?.statusCode;
  if (userEmail && (targetId.startsWith('usr-') || st === 404)) {
    try {
      const list = await httpClient.get<Array<{ id?: string; email?: string }>>('/users');
      const normalized = userEmail.trim().toLowerCase();
      const match = Array.isArray(list)
        ? list.find((u) => String(u.email || '').trim().toLowerCase() === normalized)
        : undefined;
      if (match?.id) {
        await httpClient.patch(`/users/${encodeURIComponent(match.id)}/password`, { newPassword: password });
        return { ok: true };
      }
      return { ok: false, message: 'El usuario aún no existe en el servidor.' };
    } catch (err2: any) {
      lastErr = err2;
    }
  }

  return {
    ok: false,
    message: lastErr?.message || 'No se pudo restablecer la contraseña.',
  };
}
