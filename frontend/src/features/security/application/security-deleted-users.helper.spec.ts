import { describe, it, expect, beforeEach, vi } from 'vitest';
import { markUserAsDeleted, clearDeletedUser, filterDeletedUsers } from './security-deleted-users.helper';

describe('security-deleted-users.helper', () => {
  const store = new Map<string, string>();

  beforeEach(() => {
    store.clear();
    vi.stubGlobal('localStorage', {
      getItem: vi.fn((k: string) => store.get(k) ?? null),
      setItem: vi.fn((k: string, v: string) => { store.set(k, v); }),
    });
  });

  it('filtra usuarios eliminados para que no reaparezcan tras sincronizar con backend', () => {
    const u1 = { id: 'usr-1', email: 'pedro@misincol.org', teamId: 'team-pastos', role: 'team_member' };
    const u2 = { id: 'usr-2', email: 'ana@misincol.org', teamId: 'team-wayuu', role: 'team_leader' };

    markUserAsDeleted(u1);
    const filtered = filterDeletedUsers([u1, u2]);
    expect(filtered).toHaveLength(1);
    expect(filtered[0].id).toBe('usr-2');

    clearDeletedUser('pedro@misincol.org', 'team-pastos', 'team_member');
    const restored = filterDeletedUsers([{ ...u1, id: 'usr-new' }, u2]);
    expect(restored).toHaveLength(2);
  });
});
