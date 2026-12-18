import { httpClient } from '../../../core/http/httpClient';

export interface PasswordResetResult {
  ok: boolean;
  message?: string;
}

export async function resetUserPasswordInBackend(
  userId: string,
  newPassword: string,
  userEmail?: string
): Promise<PasswordResetResult> {
  const password = String(newPassword || '');
  if (password.trim().length < 6) {
    return { ok: false, message: 'La contraseña debe tener al menos 6 caracteres.' };
  }

  let targetId = userId;
  let lastErr: any = null;

  try {
    if (!targetId.startsWith('usr-')) {
      await httpClient.patch(`/users/${targetId}/password`, { newPassword: password });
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
        await httpClient.patch(`/users/${match.id}/password`, { newPassword: password });
        return { ok: true };
      }
      return { ok: false, message: 'El usuario aún no existe en el servidor.' };
    } catch (err2: any) {
      lastErr = err2;
    }
  }

  return {
    ok: false,
    message: lastErr?.message || 'No se pudo actualizar la contraseña en el servidor.',
  };
}
