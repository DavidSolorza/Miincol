const DELETED_KEY = 'misincol_deleted_users_v1';

interface UserIdentity {
  id: string;
  email?: string;
  teamId?: string;
  role?: string;
}

function loadDeletedSet(): Set<string> {
  try {
    if (typeof localStorage === 'undefined') return new Set();
    const raw = localStorage.getItem(DELETED_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

function saveDeletedSet(set: Set<string>): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(DELETED_KEY, JSON.stringify(Array.from(set).slice(-200)));
    }
  } catch { /* ignore */ }
}

function buildCompositeKey(u: UserIdentity): string {
  return `${String(u.email || '').trim().toLowerCase()}::${u.teamId || 'national'}::${u.role || ''}`;
}

export function markUserAsDeleted(user: UserIdentity): void {
  const set = loadDeletedSet();
  if (user.id) set.add(user.id);
  if (user.email) set.add(buildCompositeKey(user));
  saveDeletedSet(set);
}

export function clearDeletedUser(email: string, teamId?: string, role?: string): void {
  const set = loadDeletedSet();
  set.delete(buildCompositeKey({ id: '', email, teamId, role }));
  saveDeletedSet(set);
}

export function filterDeletedUsers<T extends UserIdentity>(users: T[]): T[] {
  const set = loadDeletedSet();
  if (set.size === 0) return users;
  return users.filter((u) => !set.has(u.id) && (!u.email || !set.has(buildCompositeKey(u))));
}
