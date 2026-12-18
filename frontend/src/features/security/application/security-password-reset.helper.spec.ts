import { describe, it, expect, vi, afterEach } from 'vitest';
import { httpClient } from '../../../core/http/httpClient';
import { resetUserPasswordInBackend } from './security-password-reset.helper';

describe('resetUserPasswordInBackend', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('rechaza contraseñas menores a 6 caracteres sin llamar al servidor', async () => {
    const patchSpy = vi.spyOn(httpClient, 'patch');
    const res = await resetUserPasswordInBackend('123e4567', '12345', 'user@misincol.org');
    expect(res.ok).toBe(false);
    expect(res.message).toContain('6 caracteres');
    expect(patchSpy).not.toHaveBeenCalled();
  });

  it('envía PATCH /users/:id/password directamente cuando el id es de servidor', async () => {
    const patchSpy = vi.spyOn(httpClient, 'patch').mockResolvedValue({});
    const res = await resetUserPasswordInBackend('uuid-user-1', 'NuevaClave2026!', 'user@misincol.org');
    expect(res.ok).toBe(true);
    expect(patchSpy).toHaveBeenCalledWith('/users/uuid-user-1/password', { newPassword: 'NuevaClave2026!' });
  });

  it('resuelve el id real por correo cuando el id local inicia con usr-', async () => {
    const getSpy = vi.spyOn(httpClient, 'get').mockResolvedValue([
      { id: 'real-id-99', email: 'david.jouse.solorza@misincol.org' },
    ]);
    const patchSpy = vi.spyOn(httpClient, 'patch').mockResolvedValue({});

    const res = await resetUserPasswordInBackend('usr-179696-1', 'ClaveSegura2026!', 'David.Jouse.Solorza@misincol.org');

    expect(res.ok).toBe(true);
    expect(getSpy).toHaveBeenCalledWith('/users');
    expect(patchSpy).toHaveBeenCalledWith('/users/real-id-99/password', { newPassword: 'ClaveSegura2026!' });
  });

  it('retorna error legible si el servidor rechaza la petición', async () => {
    vi.spyOn(httpClient, 'patch').mockRejectedValue({ status: 403, message: 'No autorizado' });
    const res = await resetUserPasswordInBackend('uuid-user-1', 'NuevaClave2026!', 'user@misincol.org');
    expect(res.ok).toBe(false);
    expect(res.message).toBe('No autorizado');
  });
});
