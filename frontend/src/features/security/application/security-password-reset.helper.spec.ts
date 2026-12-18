import { describe, it, expect, vi, afterEach } from 'vitest';
import { httpClient } from '../../../core/http/httpClient';
import { canResetIndividualPassword, resetUserPasswordInBackend } from './security-password-reset.helper';

describe('canResetIndividualPassword', () => {
  it('habilita solo los 3 roles administrativos y sus alias', () => {
    expect(canResetIndividualPassword('national_director')).toBe(true);
    expect(canResetIndividualPassword('director_general')).toBe(true);
    expect(canResetIndividualPassword('administradora')).toBe(true);
    expect(canResetIndividualPassword('ROLE_NACIONAL')).toBe(true);
    expect(canResetIndividualPassword('ROLE_COORDINADORA_NACIONAL')).toBe(true);
    expect(canResetIndividualPassword('ROLE_DIRECTOR_GENERAL')).toBe(true);
    expect(canResetIndividualPassword('Coordinador General')).toBe(true);
  });

  it('bloquea líderes de equipo, misioneros y valores vacíos', () => {
    expect(canResetIndividualPassword('team_leader')).toBe(false);
    expect(canResetIndividualPassword('team_member')).toBe(false);
    expect(canResetIndividualPassword('ROLE_LIDER')).toBe(false);
    expect(canResetIndividualPassword('ROLE_USUARIO')).toBe(false);
    expect(canResetIndividualPassword('')).toBe(false);
    expect(canResetIndividualPassword(undefined)).toBe(false);
  });
});

describe('resetUserPasswordInBackend', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('rechaza contraseñas menores a 6 caracteres sin llamar al servidor', async () => {
    const patchSpy = vi.spyOn(httpClient, 'patch');
    const res = await resetUserPasswordInBackend('123e4567', '  12345  ', 'user@misincol.org');
    expect(res.ok).toBe(false);
    expect(res.message).toContain('6 caracteres');
    expect(patchSpy).not.toHaveBeenCalled();
  });

  it('envía PATCH /users/:id/password con la clave limpia cuando el id es de servidor', async () => {
    const patchSpy = vi.spyOn(httpClient, 'patch').mockResolvedValue({});
    const res = await resetUserPasswordInBackend('uuid-user-1', '  NuevaClave2026!  ', 'user@misincol.org');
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
    vi.spyOn(httpClient, 'patch').mockRejectedValue({ status: 400, message: 'El acceso se gestiona desde el equipo' });
    const res = await resetUserPasswordInBackend('uuid-user-1', 'NuevaClave2026!', 'user@misincol.org');
    expect(res.ok).toBe(false);
    expect(res.message).toBe('El acceso se gestiona desde el equipo');
  });
});
