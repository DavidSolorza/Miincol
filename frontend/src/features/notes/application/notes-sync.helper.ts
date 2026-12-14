import type { TeamNote, NoteCategory } from '../domain/notes.types';
import { httpClient } from '../../../core/http/httpClient';

function hasToken(): boolean {
  try {
    return typeof localStorage !== 'undefined' && Boolean(localStorage.getItem('misincol_auth_token'));
  } catch {
    return false;
  }
}

export function filterAndSortNotes(
  notes: TeamNote[],
  activeTeamId: string,
  cat: NoteCategory | 'all',
  query: string,
  sess: { role?: string; userName?: string; email?: string } | null
): TeamNote[] {
  const isAdmin = sess?.role === 'admin' || sess?.role === 'director_general' || sess?.role === 'administradora';
  const userEmail = String((sess as { email?: string } | null)?.email || '').toLowerCase();
  const userName = (sess?.userName || '').toLowerCase();
  const q = query.toLowerCase();

  return notes
    .filter((n) => {
      const vis = n.visibility || 'team';
      const isAuthor = (!!n.authorEmail && !!userEmail && n.authorEmail.toLowerCase() === userEmail) || (!!userName && n.author.toLowerCase() === userName);
      if (vis === 'admin' && !isAdmin && !isAuthor) return false;
      if (vis === 'team' && !isAdmin && n.teamId !== activeTeamId && !isAuthor) return false;
      return (cat === 'all' || n.category === cat) && (n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q));
    })
    .sort((a, b) => (a.isPinned !== b.isPinned ? (a.isPinned ? -1 : 1) : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
}

export async function fetchNotesFromBackend(teamId: string): Promise<TeamNote[] | null> {
  if (!hasToken() || !teamId) return null;
  try {
    const res = await httpClient.get<TeamNote[]>('/notes', { queryParams: { teamId } });
    return Array.isArray(res) ? res : null;
  } catch {
    return null;
  }
}

export async function syncNoteCreateToBackend(note: TeamNote): Promise<TeamNote | null> {
  if (!hasToken()) return null;
  try {
    const res = await httpClient.post<TeamNote>('/notes', note);
    return res && res.id ? res : null;
  } catch {
    return null;
  }
}

export function syncNotePinToBackend(id: string, isPinned: boolean): void {
  if (!hasToken() || !id) return;
  httpClient.patch(`/notes/${id}`, { isPinned }).catch(() => {});
}

export function syncNoteDeleteToBackend(id: string): void {
  if (!hasToken() || !id) return;
  httpClient.delete(`/notes/${id}`).catch(() => {});
}
